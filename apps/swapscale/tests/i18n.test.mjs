import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { LOCALES, TABLE, pickLocale } from '../src/i18n/index.ts';
import { matchLocale, RTL_LOCALES } from '../src/i18n/pick.ts';
import { CATEGORY_IDS, UNIT_IDS } from '../src/units.ts';

// "null" is a real word in German and Dutch, so only template leaks that no language uses are rejected.
const ok = (s, where) => {
  assert.equal(typeof s, 'string', where);
  assert.ok(s.trim().length > 0, `${where} is empty`);
  assert.ok(!/(?<!\p{L})(undefined|NaN)(?!\p{L})|\[object/u.test(s), `${where}: ${s}`);
};

test('every app language has a complete table, and only those languages', () => {
  assert.deepEqual(Object.keys(TABLE).sort(), [...LOCALES].sort());
  assert.ok(LOCALES.length > 30, 'more than 30 languages');
  const keys = Object.keys(TABLE.en).sort();
  for (const id of LOCALES) {
    assert.deepEqual(Object.keys(TABLE[id]).sort(), keys, id);
    assert.deepEqual(Object.keys(TABLE[id].unit).sort(), [...UNIT_IDS].sort(), `${id} units`);
    assert.deepEqual(Object.keys(TABLE[id].category).sort(), [...CATEGORY_IDS].sort(), `${id} categories`);
  }
});

test('every string and phrase is non-empty and keeps its arguments', () => {
  for (const id of LOCALES) {
    const s = TABLE[id];
    for (const [key, value] of Object.entries(s)) if (typeof value === 'string') ok(value, `${id}.${key}`);
    for (const u of UNIT_IDS) ok(s.unit[u], `${id}.unit.${u}`);
    for (const c of CATEGORY_IDS) ok(s.category[c], `${id}.category.${c}`);
    const plate = s.plateSpoken(s.to, s.unit.ft, '3.28084');
    assert.ok(plate.includes(s.to) && plate.includes(s.unit.ft) && plate.includes('3.28084'), `${id}.plateSpoken: ${plate}`);
    const row = s.ladderRow(s.unit.kg, '1,234.5', true);
    assert.ok(row.includes(s.unit.kg) && row.includes('1,234.5'), `${id}.ladderRow: ${row}`);
    assert.notEqual(s.ladderRow(s.unit.kg, '2', true), s.ladderRow(s.unit.kg, '2', false), `${id}.ladderRow says selected`);
    for (const n of [4, 6, 10]) {
      const d = s.digits(n);
      assert.ok(d.includes(String(n)), `${id}.digits(${n})`);
      assert.ok([...d].length <= 14, `${id}.digits(${n}) is too long: ${d}`);
    }
  }
});

test('short captions stay short in every language', () => {
  for (const id of LOCALES) {
    const s = TABLE[id];
    for (const key of ['from', 'to', 'done']) {
      assert.ok([...s[key]].length <= 14, `${id}.${key} is too long: ${s[key]}`);
      assert.ok(s[key].trim().split(/\s+/).length <= 3, `${id}.${key} has more than three words`);
    }
    for (const c of CATEGORY_IDS) assert.ok([...s.category[c]].length <= 22, `${id}.category.${c} is too long: ${s.category[c]}`);
  }
});

test('locale matching', () => {
  assert.equal(pickLocale(['de-AT']), 'de');
  assert.equal(pickLocale(['zh-Hant-TW']), 'zh-Hant');
  assert.equal(pickLocale(['zh-CN']), 'zh-Hans');
  assert.equal(pickLocale(['pt-PT']), 'pt-PT');
  assert.equal(pickLocale(['pt']), 'pt-BR');
  assert.equal(pickLocale(['no-NO']), 'nb');
  assert.equal(pickLocale(['xx', 'fr-CA']), 'fr');
  assert.equal(pickLocale([]), 'en');
  assert.equal(matchLocale(''), null);
  assert.ok(RTL_LOCALES.has('ar') && RTL_LOCALES.has('he'));
});

test('iOS lists exactly the app languages', () => {
  const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  assert.deepEqual([...app.expo.ios.infoPlist.CFBundleLocalizations].sort(), [...LOCALES].sort());
});
