import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { LOCALES, TABLE, pickLocale, spokenDuration } from '../src/i18n/index.ts';
import { matchLocale, RTL_LOCALES } from '../src/i18n/pick.ts';

const COUNTS = [0, 1, 2, 3, 4, 5, 11, 12, 21, 22, 25, 101];
const LEVELS = ['easy', 'medium', 'hard', 'expert'];
const ok = (s, where) => {
  assert.equal(typeof s, 'string', where);
  assert.ok(s.trim().length > 0, `${where} is empty`);
  assert.ok(!/(?<!\p{L})(undefined|NaN|null)(?!\p{L})|\[object/u.test(s), `${where}: ${s}`);
};

test('every app language has a complete table, and only those languages', () => {
  assert.deepEqual(Object.keys(TABLE).sort(), [...LOCALES].sort());
  assert.ok(LOCALES.length > 30, 'more than 30 languages');
  const keys = Object.keys(TABLE.en).sort();
  for (const id of LOCALES) assert.deepEqual(Object.keys(TABLE[id]).sort(), keys, id);
});

test('every string and phrase is non-empty in every language', () => {
  for (const id of LOCALES) {
    const s = TABLE[id];
    for (const [key, value] of Object.entries(s)) if (typeof value === 'string') ok(value, `${id}.${key}`);
    for (const l of LEVELS) ok(s.level[l], `${id}.level.${l}`);
    for (const n of COUNTS) {
      ok(s.mistakesCount(n), `${id}.mistakesCount(${n})`);
      ok(s.mistakesSpoken(n), `${id}.mistakesSpoken(${n})`);
      ok(s.solvedCount(n), `${id}.solvedCount(${n})`);
      ok(s.statsRow(s.level.easy, n, null), `${id}.statsRow`);
      if (n > 0) ok(s.duration(n, n, n), `${id}.duration(${n})`);
    }
    for (const d of [1, 9]) for (const notes of [true, false]) for (const left of [0, 1, 4]) {
      const key = s.padKey(d, notes, left);
      ok(key, `${id}.padKey`);
      assert.ok(key.includes(String(d)), `${id}.padKey names the digit: ${key}`);
    }
    for (const state of ['given', 'incorrect', 'entered', 'notes', 'empty']) {
      const label = s.cell(3, 7, state === 'empty' || state === 'notes' ? 0 : 5, state, state === 'notes' ? [2, 8] : []);
      ok(label, `${id}.cell(${state})`);
      assert.ok(label.includes('3') && label.includes('7'), `${id}.cell names row and column: ${label}`);
      if (state === 'notes') assert.ok(label.includes('2') && label.includes('8'), `${id}.cell lists notes: ${label}`);
    }
    ok(s.timeLabel(spokenDuration(268_000, s)), `${id}.timeLabel`);
    ok(s.solvedIn('4:28'), `${id}.solvedIn`);
    assert.ok(s.solvedIn('4:28').includes('4:28'), `${id}.solvedIn keeps the time`);
    assert.ok(s.bestFor(s.level.hard, '4:28').includes('4:28'), `${id}.bestFor keeps the time`);
    ok(s.newLevelSpoken(s.level.hard), `${id}.newLevelSpoken`);
    ok(s.statsRow(s.level.easy, 3, spokenDuration(61_000, s)), `${id}.statsRow with best`);
  }
});

test('labels under the tool icons stay short in every language', () => {
  for (const id of LOCALES) {
    const s = TABLE[id];
    for (const key of ['undo', 'erase', 'notes', 'pause', 'dailyButton', 'resume']) {
      assert.ok([...s[key]].length <= 14, `${id}.${key} is too long for its button: ${s[key]}`);
      assert.ok(s[key].trim().split(/\s+/).length <= 3, `${id}.${key} has more than three words`);
    }
    for (const l of LEVELS) assert.ok([...s.level[l]].length <= 14, `${id}.level.${l} too long: ${s.level[l]}`);
  }
});

test('English plurals and durations', () => {
  const en = TABLE.en;
  assert.equal(en.mistakesCount(1), '1 mistake');
  assert.equal(en.mistakesCount(0), '0 mistakes');
  assert.equal(en.mistakesSpoken(0), 'No mistakes');
  assert.equal(spokenDuration(3_723_000, en), '1 hour 2 minutes 3 seconds');
  assert.equal(spokenDuration(-5, en), '0 seconds');
  assert.equal(en.padKey(4, false, 0), 'Enter 4, all placed');
  assert.equal(en.padKey(4, true, 3), 'Note 4, 3 left');
  assert.equal(en.cell(3, 5, 7, 'entered', []), 'Row 3, column 5, 7, entered');
  assert.equal(en.cell(1, 2, 0, 'notes', [1, 4]), 'Row 1, column 2, notes 1 4');
});

test('pickLocale follows the preference order and falls back to English', () => {
  assert.equal(pickLocale(['de-AT']), 'de');
  assert.equal(pickLocale(['xx', 'fr-CA']), 'fr');
  assert.equal(pickLocale(['zh-Hant-TW']), 'zh-Hant');
  assert.equal(pickLocale(['zh-TW']), 'zh-Hant');
  assert.equal(pickLocale(['zh-HK']), 'zh-Hant');
  assert.equal(pickLocale(['zh-CN']), 'zh-Hans');
  assert.equal(pickLocale(['zh']), 'zh-Hans');
  assert.equal(pickLocale(['pt-PT']), 'pt-PT');
  assert.equal(pickLocale(['pt_BR']), 'pt-BR');
  assert.equal(pickLocale(['pt']), 'pt-BR');
  assert.equal(pickLocale(['no-NO']), 'nb');
  assert.equal(pickLocale(['nn']), 'nb');
  assert.equal(pickLocale(['iw-IL']), 'he');
  assert.equal(pickLocale(['in']), 'id');
  assert.equal(pickLocale(['es-419']), 'es');
  assert.equal(pickLocale([]), 'en');
  assert.equal(pickLocale(['', 'gd']), 'en');
  assert.equal(matchLocale('EN-us'), 'en');
});

test('right-to-left languages are marked, and iOS lists every app language', () => {
  assert.deepEqual([...RTL_LOCALES].sort(), ['ar', 'he']);
  const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  assert.deepEqual([...app.expo.ios.infoPlist.CFBundleLocalizations].sort(), [...LOCALES].sort());
});
