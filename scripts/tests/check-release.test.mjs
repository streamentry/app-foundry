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
const masterChecklist = readFileSync(
  new URL('../../QA-checklist-master.md', import.meta.url),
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
    qaChecklist: 'QA-checklist.md',
    openDefects: [],
    approval: 'approval',
  });
  for (const check of Object.values(evidence.checks)) {
    Object.assign(check, { passed: true, evidence: 'observed-result' });
  }
  Object.assign(evidence.telemetry, { passed: true, evidence: 'telemetry-report' });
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
  const fields = {
    'App path': app,
    'Candidate commit': commit,
    'iOS artifact': evidence.platforms.ios.artifact,
    'Android artifact': evidence.platforms.android.artifact,
    'Review date': '2026-12-05',
    'QA reviewer': 'fixture-reviewer',
    'Device matrix and test datasets': 'fixture-device-matrix',
    'Defect log and retest evidence': 'fixture-defect-review',
  };
  const completed = masterChecklist
    .replace(/^- ([^:\r\n]+):[ \t]*$/gm, (row, key) =>
      fields[key] ? `${row} ${fields[key]}` : row,
    )
    .replace(/^- \[ \] /gm, '- [x] ')
    .replace(
      /^\|\s*([A-Z][A-Z0-9]*)\s*\|([^|\r\n]*)\|[ \t]*\|[ \t]*\|$/gm,
      (_, id, title) => `| ${id} | ${title.trim()} | 9.5 | fixture-evidence-${id} |`,
    );
  const qa = { master: masterChecklist, planned: masterChecklist, completed };
  return { app, expo, design, commit, clean: true, evidence, qa };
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

test('blocks a release without passing telemetry configuration and disclosure evidence', () => {
  const input = candidate();
  input.evidence.telemetry.passed = false;
  assert.match(releaseFailures(input).join('\n'), /telemetry needs a passing result/);
  delete input.evidence.telemetry;
  assert.match(releaseFailures(input).join('\n'), /telemetry needs a passing result/);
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

test('requires a score strictly above 9 in every rubric', () => {
  const input = candidate();
  input.qa.completed = input.qa.completed.replaceAll('| 9.5 |', '| 10 |');
  assert.deepEqual(releaseFailures(input), []);
  input.qa.completed = input.qa.completed.replace(
    '| 10 | fixture-evidence-PERF',
    '| 9.1 | fixture-evidence-PERF',
  );
  assert.deepEqual(releaseFailures(input), []);
  input.qa.completed = input.qa.completed.replace(
    '| 9.1 | fixture-evidence-PERF',
    '| 9 | fixture-evidence-PERF',
  );
  assert.match(releaseFailures(input).join('\n'), /PERF needs one score strictly above 9\/10/);
});

test('blocks missing and out-of-range scores and unsupported rubric judgments', () => {
  const input = candidate();
  input.qa.completed = input.qa.completed
    .replace(/^\| UX \|[^\r\n]*\n/m, '')
    .replace('| 9.5 | fixture-evidence-DSN', '| 10.1 | fixture-evidence-DSN')
    .replace('fixture-evidence-A11Y', ' ');
  const failures = releaseFailures(input).join('\n');
  assert.match(failures, /UX needs one score/);
  assert.match(failures, /DSN needs one score/);
  assert.match(failures, /A11Y needs an evidence reference/);
});

test('blocks a missing or incomplete app checklist and a missing completed review', () => {
  const input = candidate();
  assert.match(
    releaseFailures({ ...input, qa: { ...input.qa, planned: '' } }).join('\n'),
    /Commit apps\/example\/QA-checklist\.md/,
  );
  input.qa.planned = input.qa.planned.replace(/^- \[ \] A11Y-01[^\r\n]*\n/m, '');
  assert.match(releaseFailures(input).join('\n'), /Missing or changed: A11Y-01/);
  input.qa.completed = '';
  assert.match(releaseFailures(input).join('\n'), /Set qaChecklist in the release evidence/);
});

test('requires completed master cases and app-specific cases even with passing scores', () => {
  const input = candidate();
  input.qa.planned += '\n- [ ] DATA-90 Verify retention after a corrupt restore attempt.\n';
  input.qa.completed = input.qa.completed.replace('- [x] DATA-01', '- [ ] DATA-01');
  assert.match(releaseFailures(input).join('\n'), /Unfinished or invalid: DATA-01, DATA-90/);
});

test('only accepts exclusions on conditional cases with a reason', () => {
  const input = candidate();
  const billingLine = /^- \[x\] STORE-06[^\r\n]*$/m;
  const baselineLine = /^- \[x\] NAT-01[^\r\n]*$/m;
  input.qa.completed = input.qa.completed.replace(
    billingLine,
    '$& [N/A: Free app with no billing]',
  );
  assert.deepEqual(releaseFailures(input), []);
  input.qa.completed = input.qa.completed
    .replace('Free app with no billing', ' ')
    .replace(baselineLine, '$& [N/A: No hardware available]');
  assert.match(releaseFailures(input).join('\n'), /Unfinished or invalid: NAT-01, STORE-06/);
});

test('blocks QA from a different app, source revision or artifact', () => {
  const input = candidate();
  input.qa.completed = input.qa.completed
    .replace('- App path: apps/example', '- App path: apps/other')
    .replace(`- Candidate commit: ${input.commit}`, `- Candidate commit: ${'b'.repeat(40)}`);
  input.evidence.platforms.android.artifact = 'new-signed-artifact';
  const failures = releaseFailures(input).join('\n');
  assert.match(failures, /same app and source commit/);
  assert.match(failures, /same Android artifact/);
});
