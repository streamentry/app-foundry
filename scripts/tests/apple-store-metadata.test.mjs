import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { appleMetadata } = require('../apple-store-metadata.cjs');

process.env.ASC_REVIEW_FIRST_NAME ??= 'Test';
process.env.ASC_REVIEW_LAST_NAME ??= 'Reviewer';
process.env.ASC_REVIEW_PHONE ??= '+10000000000';

function appDir(version) {
  const dir = mkdtempSync(join(tmpdir(), 'asm-'));
  writeFileSync(join(dir, 'app.json'), JSON.stringify({ expo: { version } }));
  return dir;
}

const PRIVACY = 'https://runlumi.app/apps/demo/privacy/';
const EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const TERMS = `Demo Pro: $1.99 pro Monat oder $19.99 pro Jahr. Nutzungsbedingungen: ${EULA}\nDatenschutz: ${PRIVACY}`;

function app(overrides) {
  return {
    dir: appDir('1.0.1'),
    slug: 'demo',
    name: 'Demo',
    title: 'Demo',
    subtitle: 'Demo app',
    categories: ['PRODUCTIVITY'],
    assetNoun: 'thing',
    promoText: 'Promo',
    keywords: ['demo'],
    releaseNotes: '• Fixes',
    tryIt: 'tap Add.',
    description: 'English description.',
    ...overrides,
  };
}

const locale = (extra) => ({
  title: 'Demo DE',
  subtitle: 'Demo-App',
  promoText: 'Werbung',
  keywords: ['demo'],
  description: 'Deutsche Beschreibung.',
  releaseNotes: '• Fehler behoben',
  ...extra,
});

test('a paid app without translated subscription terms is refused', () => {
  assert.throws(() => appleMetadata(app({ locales: { 'de-DE': locale() } })), /subscriptionTerms/);
});

test('translated terms must keep both prices and both links', () => {
  for (const missing of ['$1.99', '$19.99', EULA, PRIVACY]) {
    const terms = TERMS.replace(missing, '');
    assert.throws(() => appleMetadata(app({ locales: { 'de-DE': locale({ subscriptionTerms: terms }) } })), /must include/);
  }
});

test('a paid app locale description ends with its own translated terms', () => {
  const meta = appleMetadata(app({ locales: { 'de-DE': locale({ subscriptionTerms: TERMS }) } }));
  const de = meta.apple.info['de-DE'];
  assert.equal(de.description, `Deutsche Beschreibung.\n\n${TERMS}`);
  assert.equal(de.releaseNotes, '• Fehler behoben');
  assert.match(meta.apple.info['en-US'].description, /auto-renewable subscription/);
});

test('the 4000-character limit counts the appended terms', () => {
  const long = 'x'.repeat(4000 - TERMS.length - 1);
  assert.throws(() => appleMetadata(app({ locales: { 'de-DE': locale({ description: long, subscriptionTerms: TERMS }) } })), /longer than 4000/);
});

test('free apps keep working without subscription terms', () => {
  const meta = appleMetadata(app({ free: true, purpose: 'Demo.', audience: 'everyone.', locales: { 'de-DE': locale() } }));
  assert.equal(meta.apple.info['de-DE'].description, 'Deutsche Beschreibung.');
});
