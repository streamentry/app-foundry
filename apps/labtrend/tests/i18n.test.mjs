import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOCALES, TABLE, pickLocale, t } from '../src/i18n/index.ts';
import { matchLocale, RTL_LOCALES } from '../src/i18n/pick.ts';
import { en } from '../src/i18n/locales/en.ts';
import { LocalizedError, errorText, parseBackup, makeTest } from '../src/domain/index.ts';

const ok = (s, where) => {
  assert.equal(typeof s, 'string', where);
  assert.ok(s.trim().length > 0, `${where} is empty`);
  assert.ok(!/(?<!\p{L})(undefined|NaN|null)(?!\p{L})|\[object/u.test(s), `${where}: ${s}`);
};

/** Sample arguments by parameter count and name-free guesses: numbers and strings that every phrase can take. */
const SAMPLES = [
  [], ['Sample'], ['Sample', 'Other'], ['Sample', 'Other', '3 Mar 2026'], ['Sample', 'Other', '3 Mar 2026', 'x'],
];

function check(value, where, depth = 0) {
  if (typeof value === 'string') return ok(value, where);
  if (Array.isArray(value)) return value.forEach((v, i) => check(v, `${where}[${i}]`, depth + 1));
  if (typeof value === 'function') {
    const argc = Math.min(value.length, 5);
    // Numeric first argument for counts, strings elsewhere; booleans for selected/showing flags.
    const tries = [
      Array.from({ length: argc }, (_, i) => (i === 0 ? 3 : 'Sample')),
      Array.from({ length: argc }, (_, i) => (i === 0 ? 'Sample' : 3)),
      Array.from({ length: argc }, (_, i) => (i === 0 ? true : 'Sample')),
      Array.from({ length: argc }, (_, i) => (i === 0 ? 'up' : 'Sample')),
      Array.from({ length: argc }, (_, i) => (i === 0 ? 'person' : 'Sample')),
      Array.from({ length: argc }, (_, i) => (i === 0 ? 'people' : 'Sample')),
    ];
    let last;
    for (const args of tries) {
      try { ok(value(...args), `${where}(${args.join(',')})`); return; } catch (e) { last = e; }
    }
    throw last;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) check(v, `${where}.${k}`, depth + 1);
    return;
  }
  assert.fail(`${where} is not a string or function`);
}

test('English has a non-empty string or phrase for every key', () => {
  const keys = Object.keys(en);
  assert.ok(keys.length > 200, `expected a full table, got ${keys.length} keys`);
  for (const key of keys) check(en[key], `en.${key}`);
  void SAMPLES;
});

test('the table holds English, and the app picks a table for any device language', () => {
  assert.ok(TABLE.en);
  assert.equal(t.appName, 'LabTrend');
  for (const id of Object.keys(TABLE)) assert.ok(LOCALES.includes(id), id);
  assert.ok(LOCALES.length > 30, 'more than 30 languages are declared');
});

test('plural and spoken phrases read correctly in English', () => {
  assert.equal(en.exportedResults(1), 'Exported 1 result.');
  assert.equal(en.exportedResults(3), 'Exported 3 results.');
  assert.equal(en.valueLabel(1), 'Value (1 decimal)');
  assert.equal(en.valueLabel(2), 'Value (2 decimals)');
  assert.equal(en.savedAnnouncement('HbA1c 5.7 %', ''), 'HbA1c 5.7 % saved');
  assert.equal(en.changeSince('down', '0.3', '-5.26%', '3 Mar 2026'), 'Down 0.3 (-5.26%) since 3 Mar 2026');
});

test('validation errors keep their English text and localise through the table', () => {
  assert.throws(() => makeTest({ id: 't1', personId: 'p1', name: '', unit: '', low: null, high: null, decimals: 1 }), /Test name is required/);
  let caught;
  try { parseBackup('not json'); } catch (e) { caught = e; }
  assert.ok(caught instanceof LocalizedError);
  assert.ok(caught instanceof RangeError);
  assert.equal(caught.code, 'backupNotBackup');
  assert.equal(errorText(caught, en, 'x'), 'That file is not a LabTrend backup');
  const french = { ...en, errors: { ...en.errors, backupNotBackup: 'Ce fichier est invalide' } };
  assert.equal(errorText(caught, french, 'x'), 'Ce fichier est invalide');
  assert.equal(errorText(new Error('plain'), en, 'x'), 'plain');
  assert.equal(errorText('nope', en, 'fallback'), 'fallback');
});

test('labels on buttons stay within three words', () => {
  for (const key of ['save', 'cancel', 'addTest', 'addResult', 'addMedication', 'addPerson', 'saveNext', 'changeDose', 'resume', 'stop', 'edit',
    'deleteAction', 'deleteResult', 'deleteTest', 'deletePerson', 'sharePdf', 'exportCsv', 'saveBackup', 'restoreBackup', 'deleteAll', 'saveCopy',
    'reset', 'skip', 'privacy', 'supportLabel', 'showChart', 'viewAsTable']) {
    assert.ok(en[key].trim().split(/\s+/).length <= 3, `${key}: ${en[key]}`);
  }
});

test('pickLocale follows the preference order and falls back to English', () => {
  assert.equal(pickLocale(['de-AT']), 'de');
  assert.equal(pickLocale(['xx', 'fr-CA']), 'fr');
  assert.equal(pickLocale(['zh-Hant-TW']), 'zh-Hant');
  assert.equal(pickLocale(['zh-TW']), 'zh-Hant');
  assert.equal(pickLocale(['zh-CN']), 'zh-Hans');
  assert.equal(pickLocale(['pt-PT']), 'pt-PT');
  assert.equal(pickLocale(['pt']), 'pt-BR');
  assert.equal(pickLocale(['iw']), 'he');
  assert.equal(pickLocale(['xx']), 'en');
  assert.equal(pickLocale([]), 'en');
  assert.equal(matchLocale('EN-us'), 'en');
});

test('right-to-left languages are marked, and iOS lists every app language', () => {
  assert.deepEqual([...RTL_LOCALES].sort(), ['ar', 'he']);
  const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  assert.deepEqual([...app.expo.ios.infoPlist.CFBundleLocalizations].sort(), [...LOCALES].sort());
});

function* tsxFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* tsxFiles(full);
    else if (entry.name.endsWith('.tsx')) yield full;
  }
}

test('screens and components hold no raw English text', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const problems = [];
  const child = /(?<![=-])>([^<>{}=();]*[A-Za-z]{2,}[^<>{}=();]*)</g;
  const prop = /\b(?:label|title|placeholder|hint|help|text|accessibilityLabel|accessibilityHint)="[^"]*[A-Za-z]{2,}[^"]*"/g;
  for (const dir of ['app', 'src/ui']) {
    for (const file of tsxFiles(join(root, dir))) {
      const source = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      for (const m of source.matchAll(child)) if (!/^[:?&|]/.test(m[1].trim())) problems.push(`${file}: text child "${m[1].trim()}"`);
      for (const m of source.matchAll(prop)) problems.push(`${file}: prop ${m[0]}`);
    }
  }
  assert.deepEqual(problems, []);
});

const BUTTON_KEYS = ['save', 'cancel', 'addTest', 'addResult', 'addMedication', 'addPerson', 'saveNext', 'changeDose', 'resume', 'stop', 'edit',
  'deleteAction', 'deleteResult', 'deleteTest', 'deletePerson', 'sharePdf', 'exportCsv', 'saveBackup', 'restoreBackup', 'deleteAll', 'saveCopy',
  'reset', 'skip', 'privacy', 'supportLabel', 'showChart', 'viewAsTable'];
// Scripts without spaces between words are measured in characters; Vietnamese writes one syllable per word.
const UNSPACED = new Map([['ja', 12], ['zh-Hans', 12], ['zh-Hant', 12], ['th', 18]]);
const SYLLABLES = new Map([['vi', 5]]);

/** Same keys at every level (arrays may differ in length: quick-pick lists are per language). */
function sameShape(a, b, where) {
  if (Array.isArray(a)) return assert.ok(Array.isArray(b), `${where} should be a list`);
  if (typeof a === 'function') return assert.equal(typeof b, 'function', `${where} should be a phrase`);
  if (a && typeof a === 'object') {
    assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort(), `${where} keys`);
    for (const k of Object.keys(a)) sameShape(a[k], b[k], `${where}.${k}`);
    return undefined;
  }
  return assert.equal(typeof b, typeof a, where);
}

test('every language has every key, and every phrase reads without gaps', () => {
  assert.equal(Object.keys(TABLE).length, LOCALES.length, 'one table per declared language');
  for (const id of LOCALES) {
    sameShape(en, TABLE[id], id);
    for (const key of Object.keys(en)) check(TABLE[id][key], `${id}.${key}`);
  }
});

test('button labels stay short in every language', () => {
  for (const id of LOCALES) {
    for (const key of BUTTON_KEYS) {
      const label = TABLE[id][key].trim();
      if (UNSPACED.has(id)) assert.ok([...label].length <= UNSPACED.get(id), `${id}.${key}: ${label}`);
      else if (SYLLABLES.has(id)) assert.ok(label.split(/\s+/).length <= SYLLABLES.get(id), `${id}.${key}: ${label}`);
      else assert.ok(label.split(/\s+/).length <= 3, `${id}.${key}: ${label}`);
      assert.doesNotMatch(label, /^[+←→✓×]/u, `${id}.${key} starts with a glyph`);
    }
  }
});

/** Every string a table can produce, calling phrases with the same sample arguments the checks use. */
function texts(value, acc = []) {
  if (typeof value === 'string') acc.push(value);
  else if (Array.isArray(value)) value.forEach((v) => texts(v, acc));
  else if (typeof value === 'function') {
    for (const first of [3, 'Sample', true, 'up', 'person', 'people']) {
      try { const r = value(first, 'Sample', 'Sample', 'Sample'); if (typeof r === 'string') acc.push(r); } catch { /* not this shape */ }
    }
  } else if (value && typeof value === 'object') Object.values(value).forEach((v) => texts(v, acc));
  return acc;
}

test('no language calls a result normal or abnormal', () => {
  for (const id of LOCALES) {
    for (const text of texts(TABLE[id])) assert.doesNotMatch(text, /normal|abnorm|anormal/i, `${id}: ${text}`);
  }
});

test('staysOnDevice discloses anonymous usage statistics across all languages', () => {
  assert.match(en.staysOnDevice, /anonymous usage statistics/i);
  assert.doesNotMatch(en.staysOnDevice, /nothing uploads|nothing leaves|no analytics|no network/i);
  for (const id of LOCALES) {
    const line = TABLE[id].staysOnDevice;
    assert.ok(line.length >= 25, `${id}.staysOnDevice looks too short: ${line}`);
    assert.doesNotMatch(line, /nothing uploads|nothing leaves/i, `${id}.staysOnDevice overstates: ${line}`);
  }
});
