import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { releaseFailures } from '../check-release.mjs';

const evidenceTemplate = JSON.parse(
  readFileSync(new URL('../../docs/templates/RELEASE-EVIDENCE.json', import.meta.url), 'utf8'),
);
const designTemplate = readFileSync(
  new URL('../../docs/templates/APP-DESIGN-BRIEF.md', import.meta.url),
  'utf8',
);
const limits = {
  coldStartP90Ms: 2000,
  feedbackP95Ms: 100,
  slowFramesPercent: 5,
  peakMemoryMiB: 256,
  downloadMiB: 50,
};

function candidate() {
  const app = 'apps/example';
  const commit = 'a'.repeat(40);
  const expo = {
    version: '1.1.0',
    platforms: ['ios', 'android'],
    ios: { bundleIdentifier: 'example.app', buildNumber: '2' },
    android: { package: 'example.app', versionCode: 2 },
  };
  const evidence = structuredClone(evidenceTemplate);
  Object.assign(evidence, {
    app,
    commit,
    version: expo.version,
    openDefects: [],
    approval: 'approval',
  });
  for (const check of Object.values(evidence.checks)) {
    Object.assign(check, { passed: true, evidence: 'observed-result' });
  }
  for (const platform of ['ios', 'android']) {
    const record = evidence.platforms[platform];
    Object.assign(record, { appId: 'example.app', build: '2', artifact: `signed-${platform}` });
    Object.assign(record.deviceQa, { passed: true, evidence: 'device-report' });
    record.performance.evidence = 'profiler-report';
    for (const metric of Object.keys(record.performance.metrics)) {
      record.performance.metrics[metric] = limits[metric];
    }
  }
  const design = designTemplate.replace(/"(\w+)": null/g, (_, key) => `"${key}": ${limits[key]}`);
  return { app, expo, design, commit, clean: true, evidence };
}

test('accepts both signed build records when all observed values meet the committed budgets', () => {
  assert.deepEqual(releaseFailures(candidate()), []);
});

test('accepts a single platform when the app explicitly supports only that platform', () => {
  const input = candidate();
  input.expo.platforms = ['ios'];
  delete input.evidence.platforms.android;
  assert.deepEqual(releaseFailures(input), []);
});

test('blocks open defects including copy and appearance defects', () => {
  const input = candidate();
  input.evidence.openDefects = ['Typo in the empty state'];
  assert.ok(releaseFailures(input).some((failure) => failure.includes('zero open defects')));
});

test('blocks missing devices, failing checks, and a blank approval', () => {
  const input = candidate();
  delete input.evidence.platforms.android;
  input.evidence.platforms.ios.deviceQa.passed = false;
  input.evidence.checks.automation.passed = false;
  input.evidence.approval = ' ';
  const failures = releaseFailures(input).join('\n');
  assert.match(failures, /approval reference/);
  assert.match(failures, /automation needs a passing result/);
  assert.match(failures, /ios: physical device QA/);
  assert.match(failures, /android: record the signed artifact/);
});

test('treats omitted Expo platforms as both mobile platforms', () => {
  const input = candidate();
  delete input.expo.platforms;
  delete input.evidence.platforms.ios;
  assert.ok(releaseFailures(input).some((failure) => failure.includes('ios: physical device QA')));
});

test('blocks version, build, app identity and commit mismatches and a dirty tree', () => {
  const input = candidate();
  input.evidence.app = 'apps/other';
  input.evidence.commit = 'b'.repeat(40);
  input.evidence.version = '1.0.0';
  input.evidence.platforms.ios.appId = 'other.app';
  input.evidence.platforms.android.build = '1';
  input.clean = false;
  const failures = releaseFailures(input).join('\n');
  assert.match(failures, /clean source checkout/);
  assert.match(failures, /app must match/);
  assert.match(failures, /commit must match/);
  assert.match(failures, /version must match/);
  assert.match(failures, /ios: evidence must match the app identifier/);
  assert.match(failures, /android: record the build number/);
});

test('blocks a missing brief, unset budgets, missing measurements and exceeded budgets', () => {
  const input = candidate();
  assert.match(releaseFailures({ ...input, design: '' }).join('\n'), /DESIGN\.md is missing/);
  assert.match(
    releaseFailures({ ...input, design: designTemplate }).join('\n'),
    /ios: set a valid coldStartP90Ms limit/,
  );
  input.evidence.platforms.ios.performance.metrics.coldStartP90Ms = 2001;
  input.evidence.platforms.android.performance.metrics.feedbackP95Ms = null;
  const failures = releaseFailures(input).join('\n');
  assert.match(failures, /ios: coldStartP90Ms must have a numeric measurement within its budget/);
  assert.match(
    failures,
    /android: feedbackP95Ms must have a numeric measurement within its budget/,
  );
});
