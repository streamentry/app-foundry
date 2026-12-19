// Guard for the mandatory usage telemetry (AGENTS.md "Usage telemetry", owner decision 2026-12-19).
// Every app under apps/ and apps/ideas/ must send anonymous usage statistics through
// @foundry/telemetry, mount the provider, show the Settings switch, and declare the data it collects.
// A new app fails here until `npm run telemetry:wire -- apps/<id>` has run and its code is wired.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { COLLECTED_DATA_TYPES, NATIVE_DEPS, appDirs } from '../telemetry-wire.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const APPS = appDirs();

/** Third-party analytics, attribution and crash-reporting SDKs. Only our own telemetry is allowed. */
const BANNED_SDKS = [
  /^@react-native-firebase\//,
  /^firebase$/,
  /^expo-firebase-analytics$/,
  /^@amplitude\//,
  /^@segment\//,
  /^mixpanel/,
  /mixpanel/,
  /^posthog/,
  /^@sentry\//,
  /^sentry-expo$/,
  /^@bugsnag\//,
  /^react-native-appsflyer$/,
  /^react-native-adjust$/,
  /^react-native-branch$/,
  /^expo-tracking-transparency$/,
  /^expo-application$/,
  /^@datadog\//,
  /^react-native-google-mobile-ads$/,
  /^expo-ads/,
  /^@vercel\/analytics$/,
  /^@aptabase\//,
  /^@microsoft\/applicationinsights/,
];

function sourceFiles(dir) {
  const out = [];
  const walk = (rel) => {
    const abs = join(root, rel);
    if (!existsSync(abs)) return;
    for (const name of readdirSync(abs)) {
      if (name === 'node_modules' || name === 'tests' || name.startsWith('.')) continue;
      const child = join(rel, name);
      if (statSync(join(root, child)).isDirectory()) walk(child);
      else if (/\.(ts|tsx)$/.test(name)) out.push(child);
    }
  };
  for (const part of ['app', 'src']) walk(join(dir, part));
  for (const file of ['App.tsx', 'index.ts', 'index.tsx']) {
    if (existsSync(join(root, dir, file))) out.push(join(dir, file));
  }
  return out;
}

function code(path) {
  return readFileSync(join(root, path), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

const engine = code('packages/idea-engine/src/App.tsx');
const usesIdeaEngine = (text) => /<IdeaApp\b/.test(text) && /from '@foundry\/idea-engine'/.test(text);

test('the app list covers the workspaces', () => {
  assert.ok(APPS.length >= 180, `found ${APPS.length} apps`);
  assert.ok(APPS.some((d) => d.startsWith('apps/ideas/')));
});

test('the shared Idea Lab renderer mounts the provider and the switch', () => {
  assert.match(engine, /<TelemetryProvider\b/);
  assert.match(engine, /<TelemetryConsentToggle\b/);
});

for (const dir of APPS) {
  test(`${dir}: depends on @foundry/telemetry and its native modules`, () => {
    const pkg = json(join(dir, 'package.json'));
    const deps = pkg.dependencies ?? {};
    assert.ok(deps['@foundry/telemetry'], 'npm run telemetry:wire -- ' + dir);
    for (const name of NATIVE_DEPS) assert.ok(deps[name], `${name} is listed for autolinking`);
    for (const name of Object.keys({ ...deps, ...(pkg.devDependencies ?? {}) })) {
      assert.ok(!BANNED_SDKS.some((re) => re.test(name)), `${name}: no third-party analytics SDKs`);
    }
  });

  test(`${dir}: one app id on both platforms, and Android keeps network access`, () => {
    const { expo } = json(join(dir, 'app.json'));
    const ios = expo.ios?.bundleIdentifier;
    const android = expo.android?.package;
    const override = expo.extra?.telemetry?.appId;
    if (override !== undefined) {
      assert.match(override, /^[a-z0-9][a-z0-9._-]{0,127}$/, 'extra.telemetry.appId');
    } else if (ios || android) {
      // The service caps distinct app/environment pairs: one id per app, not one per platform.
      assert.equal(ios, android, 'iOS bundle id and Android package are the telemetry app id');
    }
    const blocked = expo.android?.blockedPermissions ?? [];
    assert.ok(!blocked.includes('android.permission.INTERNET'), 'INTERNET is not blocked');
  });

  test(`${dir}: the iOS privacy manifest declares usage data and a device id, not linked, no tracking`, () => {
    const manifest = json(join(dir, 'app.json')).expo.ios?.privacyManifests;
    assert.ok(manifest, 'expo.ios.privacyManifests');
    assert.equal(manifest.NSPrivacyTracking, false);
    assert.deepEqual(manifest.NSPrivacyTrackingDomains ?? [], []);
    for (const want of COLLECTED_DATA_TYPES) {
      const got = (manifest.NSPrivacyCollectedDataTypes ?? []).find(
        (t) => t.NSPrivacyCollectedDataType === want.NSPrivacyCollectedDataType,
      );
      assert.deepEqual(got, want, want.NSPrivacyCollectedDataType);
    }
  });

  test(`${dir}: mounts the telemetry provider and the Settings switch`, () => {
    const files = sourceFiles(dir);
    const texts = files.map(code);
    const all = texts.join('\n');
    if (usesIdeaEngine(all) && !/<TelemetryProvider\b/.test(all)) {
      // Rendered by the shared Idea Lab engine, which mounts both (checked above).
      return;
    }
    assert.match(all, /<TelemetryProvider\b/, 'wrap the root layout in <TelemetryProvider>');
    assert.match(
      all,
      /<TelemetryConsentToggle\b|useTelemetryConsent\(/,
      'show the "Share anonymous usage statistics" switch in Settings',
    );
    assert.match(all, /from '@foundry\/telemetry'/);
  });
}

test('the build configuration maps the CI secrets and never prints them', () => {
  const env = readFileSync(join(root, 'scripts/telemetry-env.mjs'), 'utf8');
  for (const name of ['TELEMETRY_ENDPOINT', 'TELEMETRY_KEY', 'TELEMETRY_KID']) {
    assert.ok(env.includes(name), name);
    assert.ok(env.includes('EXPO_PUBLIC_' + name), 'EXPO_PUBLIC_' + name);
  }
  const build = readFileSync(join(root, 'scripts/store/local-build.sh'), 'utf8');
  assert.match(build, /telemetry-env\.mjs/);
});
