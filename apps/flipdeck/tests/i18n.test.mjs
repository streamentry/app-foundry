import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { LOCALES, TABLE, pickLocale } from '../src/i18n/index.ts';
import { matchLocale, RTL_LOCALES } from '../src/i18n/pick.ts';

const CODES = ['frontEmpty', 'frontLong', 'backEmpty', 'backLong', 'nameEmpty', 'nameLong'];
// Only template leaks that no language uses as a word are rejected.
const ok = (s, where) => {
  assert.equal(typeof s, 'string', where);
  assert.ok(s.trim().length > 0, `${where} is empty`);
  assert.ok(!/(?<!\p{L})(undefined|NaN|null)(?!\p{L})|\[object|\$\{/u.test(s), `${where}: ${s}`);
};
const has = (s, part, where) => assert.ok(s.includes(part), `${where} drops "${part}": ${s}`);
const words = (s) => s.trim().split(/\s+/).length;

test('more than 30 languages, each with every key', () => {
  assert.ok(LOCALES.length > 30);
  assert.deepEqual(Object.keys(TABLE).sort(), [...LOCALES].sort());
  const keys = Object.keys(TABLE.en).sort();
  for (const id of LOCALES) assert.deepEqual(Object.keys(TABLE[id]).sort(), keys, id);
});

test('every string is non-empty and every phrase keeps its arguments', () => {
  for (const id of LOCALES) {
    const s = TABLE[id];
    for (const [key, value] of Object.entries(s)) if (typeof value === 'string') ok(value, `${id}.${key}`);
    for (const n of [0, 1, 2, 3, 5, 11, 21, 22, 25, 101]) {
      for (const key of ['heroSpoken', 'heroUnit', 'streak', 'deckRowMeta', 'deleteDeckBody', 'chipDays', 'dueInSpoken', 'intervalHint', 'added', 'cardLimit', 'deckLimit', 'previewMore']) {
        ok(s[key](n, 0), `${id}.${key}(${n})`);
      }
      for (const key of ['heroSpoken', 'streak', 'deleteDeckBody', 'chipDays', 'dueInSpoken', 'intervalHint', 'added', 'cardLimit', 'deckLimit', 'previewMore']) {
        has(s[key](n), String(n), `${id}.${key}(${n})`);
      }
      const next = s.nextStudy(n, 3);
      has(next, String(n), `${id}.nextStudy`); has(next, '3', `${id}.nextStudy days`);
      ok(s.nextStudy(n, 1), `${id}.nextStudy(${n}, 1)`);
      const meta = s.deckRowMeta(n, 4); has(meta, String(n), `${id}.deckRowMeta`); has(meta, '4', `${id}.deckRowMeta fresh`);
      const status = s.pasteStatus(n, 2, 7); has(status, String(n), `${id}.pasteStatus`); has(status, '2', `${id}.pasteStatus dup`); has(status, '7', `${id}.pasteStatus skipped`);
      assert.ok(!s.pasteStatus(9, 0, 0).includes('0'), `${id}.pasteStatus leaves out zero parts: ${s.pasteStatus(9, 0, 0)}`);
    }
    has(s.deckRowSpoken('Kanji N5', 12, 4), 'Kanji N5', `${id}.deckRowSpoken`);
    has(s.deleteDeckTitle('Kanji N5'), 'Kanji N5', `${id}.deleteDeckTitle`);
    has(s.answerSpoken('perro'), 'perro', `${id}.answerSpoken`);
    has(s.cardSpoken('perro'), 'perro', `${id}.cardSpoken`);
    const both = s.cardAnsweredSpoken('perro', 'dog'); has(both, 'perro', id); has(both, 'dog', id);
    const sum = s.sessionSummary(12, 9); has(sum, '12', `${id}.sessionSummary`); has(sum, '9', `${id}.sessionSummary`);
    const prog = s.progressValue(3, 10); has(prog, '3', id); has(prog, '10', id);
    const cnt = s.searchCount(3, 240); has(cnt, '3', id); has(cnt, '240', id);
    has(s.gradeSpoken(s.good, 6), s.good, `${id}.gradeSpoken`); has(s.gradeSpoken(s.good, 6), '6', `${id}.gradeSpoken days`);
    has(s.gradeSpoken(s.again, null), s.again, `${id}.gradeSpoken again`);
    has(s.less(s.newPerDay), s.newPerDay, `${id}.less`); has(s.more(s.newPerDay), s.newPerDay, `${id}.more`);
    assert.notEqual(s.less('x'), s.more('x'), `${id} less/more differ`);
    has(s.footer('1.0.2'), '1.0.2', `${id}.footer`);
    const all = s.deleteAllBody(3, 240); has(all, '3', id); has(all, '240', id);
    for (const code of CODES) ok(s.fieldError(code, 500), `${id}.fieldError(${code})`);
    assert.equal(new Set(CODES.map((c) => s.fieldError(c, 40))).size, CODES.length, `${id}.fieldError messages differ`);
    has(s.pasteHeader, ' - ', `${id}.pasteHeader`);
    for (const line of s.pastePlaceholder.split('\n')) has(line, ' - ', `${id}.pastePlaceholder`);
    assert.equal(s.pastePlaceholder.split('\n').length, 2, `${id}.pastePlaceholder has two lines`);
  }
});

test('Western digits everywhere', () => {
  for (const id of LOCALES) {
    const s = TABLE[id];
    for (const text of [s.heroSpoken(12), s.streak(3), s.chipDays(4), s.intervalHint(6), s.sessionSummary(12, 9), s.cardLimit(2000)]) {
      assert.ok(!/[\u0660-\u0669\u06F0-\u06F9\u0966-\u096F\u0E50-\u0E59]/u.test(text), `${id}: ${text}`);
    }
  }
});

test('visible button labels stay at one to three words (CJK and Thai counted by length)', () => {
  const keys = ['study', 'newDeck', 'addCard', 'paste', 'back', 'undo', 'showAnswer', 'save', 'deleteCard', 'create', 'again', 'good', 'easy', 'deleteAllConfirm'];
  for (const id of LOCALES) {
    for (const key of keys) {
      const v = TABLE[id][key];
      const spaced = /\s/.test(v.trim());
      assert.ok(spaced ? words(v) <= 3 : [...v].length <= 16, `${id}.${key}: ${v}`);
    }
    assert.ok(words(TABLE[id].addN(12)) <= 3, `${id}.addN: ${TABLE[id].addN(12)}`);
  }
});

test('very short status chips fit their pill', () => {
  for (const id of LOCALES) {
    const s = TABLE[id];
    for (const v of [s.chipNew, s.chipDue, s.chipDays(30), s.intervalHint(120), s.againHint]) assert.ok([...v].length <= 12, `${id}: ${v}`);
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
  assert.equal(pickLocale(['xx']), 'en');
  assert.equal(matchLocale(''), null);
  assert.deepEqual([...RTL_LOCALES].sort(), ['ar', 'he']);
});

test('iOS lists exactly the app languages', () => {
  const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  assert.deepEqual([...app.expo.ios.infoPlist.CFBundleLocalizations].sort(), [...LOCALES].sort());
});
