// Wires @foundry/telemetry into an app's configuration. Every app gets it (AGENTS.md, "Usage
// telemetry"). Run it when you create an app, then mount the provider and the Settings switch:
//
//   npm run telemetry:wire -- apps/<app-id>     one app
//   npm run telemetry:wire -- --all             every app under apps/ and apps/ideas/
//
// It is idempotent. It adds the package and its native modules to package.json and declares the
// collected data in the iOS privacy manifest. `npm run telemetry:check` fails until the code is
// wired too. Run `npm install` afterwards, and rebuild the native app: expo-crypto is native.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

const telemetryPkg = JSON.parse(readFileSync(join(root, 'packages/telemetry/package.json'), 'utf8'));
/** Native modules the package needs; each app lists them so Expo autolinking includes them. */
export const NATIVE_DEPS = ['expo-crypto', 'expo-sqlite', 'expo-constants'];

const collected = (type) => ({
  NSPrivacyCollectedDataType: type,
  NSPrivacyCollectedDataTypeLinked: false,
  NSPrivacyCollectedDataTypeTracking: false,
  NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAnalytics'],
});

/** What the telemetry collects, as Apple's privacy manifest names it: not linked, not tracking. */
export const COLLECTED_DATA_TYPES = [
  collected('NSPrivacyCollectedDataTypeProductInteraction'),
  collected('NSPrivacyCollectedDataTypeDeviceID'),
  // The service stores the country it works out from the request's IP address.
  collected('NSPrivacyCollectedDataTypeCoarseLocation'),
];

export function appDirs() {
  const list = [];
  for (const base of ['apps', 'apps/ideas']) {
    for (const name of readdirSync(join(root, base)).sort()) {
      const dir = `${base}/${name}`; // forward slashes on every system, as callers compare them
      if (existsSync(join(root, dir, 'app.json'))) list.push(dir);
    }
  }
  return list;
}

function writeJson(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
}

function wirePackage(dir) {
  const path = join(root, dir, 'package.json');
  const pkg = JSON.parse(readFileSync(path, 'utf8'));
  const deps = { ...(pkg.dependencies ?? {}) };
  let changed = false;
  const want = { '@foundry/telemetry': telemetryPkg.version };
  for (const name of NATIVE_DEPS) want[name] = telemetryPkg.dependencies[name];
  for (const [name, version] of Object.entries(want)) {
    if (!deps[name]) {
      deps[name] = version;
      changed = true;
    }
  }
  if (changed) writeJson(path, { ...pkg, dependencies: deps });
  return changed;
}

function sameType(a, b) {
  return a.NSPrivacyCollectedDataType === b.NSPrivacyCollectedDataType;
}

function wireAppJson(dir) {
  const path = join(root, dir, 'app.json');
  const config = JSON.parse(readFileSync(path, 'utf8'));
  const expo = config.expo ?? {};
  const ios = expo.ios ?? {};
  const manifest = ios.privacyManifests ?? {};
  const types = Array.isArray(manifest.NSPrivacyCollectedDataTypes)
    ? manifest.NSPrivacyCollectedDataTypes
    : [];
  const missing = COLLECTED_DATA_TYPES.filter((want) => !types.some((t) => sameType(t, want)));
  const next = {
    NSPrivacyTracking: false,
    NSPrivacyTrackingDomains: [],
    ...manifest,
    NSPrivacyCollectedDataTypes: [...types, ...missing],
  };
  if (missing.length === 0 && manifest.NSPrivacyTracking === false) return false;
  writeJson(path, { ...config, expo: { ...expo, ios: { ...ios, privacyManifests: next } } });
  return true;
}

export function wire(dir) {
  if (!existsSync(join(root, dir, 'app.json'))) throw new Error(`${dir}: no app.json`);
  return { pkg: wirePackage(dir), appJson: wireAppJson(dir) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const dirs = args.includes('--all') ? appDirs() : args;
  if (dirs.length === 0) {
    console.error('Usage: npm run telemetry:wire -- apps/<app-id> | --all');
    process.exit(2);
  }
  let changed = 0;
  for (const dir of dirs) {
    const result = wire(dir);
    if (result.pkg || result.appJson) {
      changed += 1;
      console.log(`${dir}: ${[result.pkg && 'package.json', result.appJson && 'app.json'].filter(Boolean).join(', ')}`);
    }
  }
  console.log(`Telemetry config wired in ${changed} of ${dirs.length} apps. Run npm install next.`);
}
