// Release invariants for the free-first pro vertical cohort (docs/research/2026-12-05-pro-vertical-cohort.md).
// Usage: node scripts/check-pro-vertical-apps.mjs [appId ...]
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(rootDir, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const exists = (path) => existsSync(join(rootDir, path));

export const VERTICAL_APPS = [
  'flarecheck', 'coilnote', 'pitchsquare', 'drytrace', 'ampbench',
  'beadmark', 'taillog', 'changeslip', 'coldhold', 'hoistlog',
  'cabquote', 'liftsheet', 'bidwalk', 'paintbid', 'sweepproof',
  'careledger', 'unitminute', 'borderbook', 'labtrend', 'parentlog', 'iepbinder', 'sololedger',
];

const BILLING = /expo-iap|@foundry\/pro-access|react-native-iap|revenuecat|paywall|subscribe|subscription|\bPro plan\b/i;
const CLAIMS = /\b(nfpa|nec 20\d\d|code[- ]compliant|haccp certified|airworthy|legally binding|e-?signature|iicrc certified|osha compliant)\b/i;

function sourceFiles(dir) {
  const out = [];
  for (const name of readdirSync(join(rootDir, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(join(rootDir, rel)).isDirectory()) out.push(...sourceFiles(rel));
    else if (/\.(tsx?|mjs)$/.test(name)) out.push(rel);
  }
  return out;
}

const requested = process.argv.slice(2);
const targets = requested.length ? requested : VERTICAL_APPS;
const bundleIds = new Set();

for (const id of targets) {
  assert.ok(VERTICAL_APPS.includes(id), `${id}: not in the vertical cohort`);
  const dir = `apps/${id}`;
  const pkg = json(`${dir}/package.json`);
  const { expo } = json(`${dir}/app.json`);
  const bundle = `app.runlumi.tiniapps.${id}`;

  assert.equal(pkg.name, `@foundry/${id}`);
  assert.equal(pkg.main, 'expo-router/entry');
  for (const dep of Object.keys(pkg.dependencies)) assert.ok(!BILLING.test(dep), `${id}: billing dependency ${dep}`);
  assert.equal(expo.ios.bundleIdentifier, bundle, `${id}: iOS bundle id`);
  assert.equal(expo.android.package, bundle, `${id}: Android package`);
  assert.ok(!expo.android.permissions.includes('com.android.vending.BILLING'), `${id}: no billing permission`);
  assert.ok(!JSON.stringify(expo.plugins).includes('expo-iap'), `${id}: no expo-iap plugin`);
  assert.equal(expo.ios.config?.usesNonExemptEncryption, false, `${id}: export compliance`);
  assert.equal(expo.ios.privacyManifests?.NSPrivacyTracking, false, `${id}: no tracking`);
  // Usage statistics (docs/TELEMETRY.md): product interaction and device ID, not linked, not tracking.
  const collected = expo.ios.privacyManifests?.NSPrivacyCollectedDataTypes ?? [];
  for (const type of ['ProductInteraction', 'DeviceID', 'CoarseLocation']) {
    const entry = collected.find((c) => c.NSPrivacyCollectedDataType === `NSPrivacyCollectedDataType${type}`);
    assert.ok(entry, `${id}: privacy manifest declares ${type}`);
    assert.equal(entry.NSPrivacyCollectedDataTypeLinked, false, `${id}: ${type} not linked`);
    assert.equal(entry.NSPrivacyCollectedDataTypeTracking, false, `${id}: ${type} not used for tracking`);
  }
  assert.ok(!bundleIds.has(bundle), `${id}: unique bundle id`);
  bundleIds.add(bundle);

  for (const icon of [expo.icon, expo.android.adaptiveIcon.foregroundImage]) {
    assert.ok(exists(`${dir}/${icon.replace('./', '')}`), `${id}: ${icon} exists`);
  }
  for (const doc of ['DESIGN.md', 'README.md', 'QA.md', 'QA-checklist.md', 'STORE-LISTING-DRAFT.md', 'store.config.js', 'eas.json']) {
    assert.ok(exists(`${dir}/${doc}`), `${id}: ${doc}`);
  }
  assert.match(read(`${dir}/DESIGN.md`), /## Performance budgets[\s\S]*```json/, `${id}: DESIGN.md performance budgets`);
  assert.match(read(`${dir}/store.config.js`), /free:\s*true/, `${id}: store metadata in free mode`);
  for (const path of ['app/_layout.tsx', 'app/index.tsx', 'app/settings.tsx', 'src/data/repository.ts', 'src/services/files.ts', 'src/ui/palette.ts', 'tests/palette.test.mjs']) {
    assert.ok(exists(`${dir}/${path}`), `${id}: ${path}`);
  }
  assert.ok(!exists(`${dir}/app/pro.tsx`), `${id}: no paywall screen`);

  for (const file of [...sourceFiles(`${dir}/app`), ...sourceFiles(`${dir}/src`)]) {
    const text = read(file);
    assert.ok(!BILLING.test(text), `${file}: billing or subscription wording`);
    assert.ok(!CLAIMS.test(text), `${file}: compliance or certification claim`);
    assert.ok(!/\bany\b\s*[;,)>\]]|:\s*any\b|as any\b/.test(text), `${file}: uses any`);
    assert.ok(!/fetch\(|XMLHttpRequest|axios/.test(text), `${file}: network request`);
  }

  const links = read(`${dir}/src/links.ts`);
  assert.ok(links.includes(`runlumi.app/apps/${id}/privacy/`), `${id}: privacy link`);
  for (const page of ['index', 'privacy', 'support']) {
    assert.ok(exists(`site/src/pages/${id}/${page}.astro`), `${id}: site ${page} page`);
  }
}

console.log(`Vertical cohort verified: ${targets.join(', ')} (${targets.length}/${VERTICAL_APPS.length}).`);
