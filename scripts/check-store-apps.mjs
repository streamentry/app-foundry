// Release invariants for Tini subscription apps promoted from the research cohort.
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const json = (path) => JSON.parse(read(path));

export const STORE_APPS = ['acrefolio', 'rigatlas', 'hullledger', 'certoak', 'scalerota'];

const present = STORE_APPS.filter((id) => existsSync(new URL(`apps/${id}/package.json`, root)));
const bundleIds = new Set();

for (const id of present) {
  const pkg = json(`apps/${id}/package.json`);
  const { expo } = json(`apps/${id}/app.json`);
  const bundle = `app.runlumi.tiniapps.${id}`;
  assert.equal(pkg.name, `@foundry/${id}`);
  assert.equal(pkg.main, 'expo-router/entry');
  assert.ok(pkg.dependencies['@foundry/pro-access'], `${id}: uses shared Pro access`);
  assert.ok(pkg.dependencies['expo-iap'], `${id}: declares expo-iap for autolinking`);
  assert.equal(expo.ios.bundleIdentifier, bundle, `${id}: iOS bundle id`);
  assert.equal(expo.android.package, bundle, `${id}: Android package`);
  assert.ok(expo.plugins.includes('expo-iap'), `${id}: expo-iap config plugin`);
  assert.ok(expo.android.permissions.includes('com.android.vending.BILLING'), `${id}: billing permission`);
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
  for (const icon of [expo.icon, expo.android.adaptiveIcon.foregroundImage]) {
    assert.ok(existsSync(new URL(`apps/${id}/${icon.replace('./', '')}`, root)), `${id}: ${icon} exists`);
  }
  assert.ok(existsSync(new URL(`apps/${id}/eas.json`, root)), `${id}: eas.json`);
  for (const doc of ['README.md', 'STORE-LISTING-DRAFT.md', 'QA.md']) {
    assert.ok(existsSync(new URL(`apps/${id}/${doc}`, root)), `${id}: ${doc}`);
  }
  const state = read(`apps/${id}/src/state/AppState.tsx`);
  assert.ok(state.includes(`'${bundle}.pro.monthly'`) && state.includes(`'${bundle}.pro.annual'`), `${id}: product ids match bundle`);
  assert.match(state, /freeAssetLimit:\s*1\b/, `${id}: free tier is one asset`);
  const links = read(`apps/${id}/src/links.ts`);
  assert.ok(links.includes(`runlumi.app/apps/${id}/privacy/`), `${id}: privacy link`);
  for (const page of ['index', 'privacy', 'support']) {
    assert.ok(existsSync(new URL(`site/src/pages/${id}/${page}.astro`, root)), `${id}: site ${page} page`);
  }
  assert.ok(!bundleIds.has(bundle), `${id}: unique bundle id`);
  bundleIds.add(bundle);
}

console.log(`Store apps verified: ${present.join(', ') || 'none'} (${present.length}/${STORE_APPS.length}).`);
