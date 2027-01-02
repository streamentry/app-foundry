import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkTranslation, createTranslator } from '@foundry/i18n/core';
import { en } from '../src/i18n/en.ts';
import { LANGUAGE_TAGS, LANGUAGES } from '../src/i18n/languages.ts';
import { LOADERS } from '../src/i18n/loaders.ts';
import { buildTextSummary } from '../src/domain/log.ts';
import { UserError, errorText, renderMsg } from '../src/domain/messages.ts';
import { buildReading } from '../src/domain/readings.ts';
import { parseBackup } from '../src/domain/backup.ts';
import { spokenTemp } from '../src/domain/temperature.ts';
import { describeLimits, makeUnit } from '../src/domain/units.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const dictionary = (tag) => JSON.parse(readFileSync(join(root, 'src/i18n/locales', `${tag}.json`), 'utf8'));
const translator = (tag) => createTranslator(en, tag === 'en' ? null : dictionary(tag), tag);
const TRANSLATED = LANGUAGE_TAGS.filter((tag) => tag !== 'en');

test('seventy-one languages, each with a native name, a loader and a dictionary file', () => {
  assert.equal(LANGUAGE_TAGS.length, 71);
  assert.ok(LANGUAGE_TAGS.every((tag) => LANGUAGES[tag].trim() !== ''));
  assert.deepEqual(Object.keys(LOADERS).sort(), [...TRANSLATED].sort());
  assert.deepEqual(readdirSync(join(root, 'src/i18n/locales')).sort(), TRANSLATED.map((tag) => `${tag}.json`).sort());
});

test('app.json lists the same languages for both platforms', () => {
  const { expo } = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8'));
  assert.deepEqual([...expo.ios.infoPlist.CFBundleLocalizations].sort(), [...LANGUAGE_TAGS].sort());
});

for (const tag of TRANSLATED) {
  test(`${tag} (${LANGUAGES[tag]}) has every key, plural form and placeholder`, () => {
    assert.deepEqual(checkTranslation(en, dictionary(tag), tag), []);
  });
}

function sourceFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'en.ts' || name === 'locales') continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name)) out.push(path);
  }
  return out;
}
const files = () => [...sourceFiles(join(root, 'app')), ...sourceFiles(join(root, 'src'))];

test('every key used in the source exists in English', () => {
  const missing = [];
  for (const file of files()) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/\bt\(\s*'([\w.]+)'/g)) {
      if (!(m[1] in en)) missing.push(`${file}: t('${m[1]}')`);
    }
    for (const m of text.matchAll(/\btn\(\s*'([\w.]+)'/g)) {
      if (!(`${m[1]}.other` in en)) missing.push(`${file}: tn('${m[1]}')`);
    }
    for (const m of text.matchAll(/(?:\bmsg\(|UserError\()\s*'([\w.]+)'/g)) {
      if (!(m[1] in en)) missing.push(`${file}: message '${m[1]}'`);
    }
  }
  assert.deepEqual(missing, []);
});

test('every English key is used somewhere in the source', () => {
  const all = files().map((f) => readFileSync(f, 'utf8')).join('\n');
  const unused = Object.keys(en)
    .map((k) => { const base = k.replace(/\.(one|other)$/, ''); return `${base}.one` in en && `${base}.other` in en ? base : k; })
    .filter((k, i, a) => a.indexOf(k) === i)
    .filter((k) => !all.includes(`'${k}'`));
  assert.deepEqual(unused, []);
});

test('plural keys give the right form per language', () => {
  const english = translator('en');
  assert.equal(english.tn('count.reading', 1), '1 reading');
  assert.equal(english.tn('count.reading', 3), '3 readings');
  assert.equal(translator('de').tn('count.reading', 2), '2 Messwerte');
  assert.equal(translator('fr').tn('count.reading', 1), '1 relevé');
  assert.equal(translator('ja').tn('count.reading', 2), '測定値 2 件');
});

test('domain errors carry a key and translate for display; the English text stays in the message', () => {
  const cooler = makeUnit({ id: 'u1', name: 'Cooler', kind: 'cold', minTenths: null, maxTenths: 50, intervalHours: 4 });
  let caught;
  try { buildReading({ id: 'r1', unit: cooler, tenths: 60, initials: 'jd', now: Date.UTC(2026, 11, 5) }); } catch (e) { caught = e; }
  assert.ok(caught instanceof UserError && caught instanceof RangeError);
  assert.match(caught.message, /what you did/);
  const german = translator('de').t;
  const de = dictionary('de');
  assert.equal(errorText(german, caught, 'err.generic'), de['err.needAction']);
  assert.equal(errorText(german, new Error('boom'), 'err.generic'), de['err.generic']);
  assert.ok(renderMsg(german, { key: 'err.required', vars: { label: { key: 'noun.unitName' } } }).includes(de['noun.unitName']));
  assert.throws(() => parseBackup('nope'), UserError);
});

test('spoken temperatures, limits and the text summary follow the language', () => {
  const t = (code) => translator(code).t;
  assert.equal(spokenTemp(-180, 'C', '.', t('de')), 'minus 18.0 Grad Celsius');
  assert.equal(spokenTemp(50, 'F', '.', t('ja')), '華氏41.0度');
  assert.equal(describeLimits({ minTenths: null, maxTenths: 50 }, (x) => String(x), t('es')), 'máx. 50');
  const cooler = makeUnit({ id: 'u1', name: 'Kühlzelle', kind: 'cold', minTenths: null, maxTenths: 50, intervalHours: 4 });
  const at = new Date(2026, 11, 5, 9, 0).getTime();
  const out = buildReading({ id: 'r1', unit: cooler, tenths: 60, initials: 'jd', now: at, action: 'Ware umgelagert', note: 'Tür offen' });
  const text = buildTextSummary({ from: '2026-12-05', to: '2026-12-05', units: [cooler], readings: [out], ticks: [], items: [], scale: 'C', t: t('de') });
  const de = dictionary('de');
  assert.ok(text.startsWith(de['summary.title'].replace('{from}', '2026-12-05').replace('{to}', '2026-12-05')));
  assert.ok(text.includes(`09:00  Kühlzelle  6.0°C  ${de['reading.status.high']}  JD  (${de['limits.max'].replace('{value}', '5.0°C')})`), text);
  assert.ok(text.includes('      Ware umgelagert\n      Tür offen'));
  assert.ok(text.includes(de['log.noRecheck']));
});
