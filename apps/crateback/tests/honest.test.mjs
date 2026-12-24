import test from 'node:test';
import assert from 'node:assert/strict';
import { addStop, checkStop, crateDue, holdings, outNow } from '../src/domain/ledger.ts';
import { LINES, planNudge, renderLine } from '../src/domain/nudges.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { statement, statementText } from '../src/domain/statement.ts';
import { BACKUP_MAX_BYTES, exportBackup, parseBackup } from '../src/domain/backup.ts';
import { book2, longBook, stop, TODAY } from './kit.mjs';

const plan = (book, over = {}) =>
  planNudge({
    book,
    now: new Date(`${TODAY}T15:00:00`).getTime(),
    settings: DEFAULT_SETTINGS,
    history: [],
    lastOpenDay: TODAY,
    usualHour: 10,
    permitted: true,
    ...over,
  });

test('a reminder counts only the crates past the limit, not everything the customer holds', () => {
  let b = book2();
  b = addStop(b, stop('old', 'deli', '2026-11-02', [['milk', 7, 0]]), TODAY);
  b = addStop(b, stop('new', 'deli', '2026-12-23', [['milk', 40, 0]]), TODAY);
  assert.equal(crateDue(b, 'deli', TODAY, 28), 7);
  const n = plan(b);
  assert.equal(n.values.crates, 7);
  assert.equal(n.values.customers, 1);
  assert.equal(n.values.limit, 28);
});

test('returns come off the crates past the limit first', () => {
  let b = book2();
  b = addStop(b, stop('old', 'deli', '2026-11-02', [['milk', 7, 0]]), TODAY);
  b = addStop(b, stop('back', 'deli', '2026-12-01', [['milk', 0, 5]]), TODAY);
  assert.equal(crateDue(b, 'deli', TODAY, 28), 2);
  assert.equal(crateDue(b, 'deli', TODAY, 60), 0);
});

test('a line that says "or more" uses the limit, because only the oldest crate has the oldest age', () => {
  const values = { customers: 2, crates: 9, days: 55, limit: 28 };
  for (const l of LINES.overdue) {
    const { title, body } = renderLine(l, values);
    if (/or more|or longer|beyond|have not come home/.test(body)) {
      assert.match(body, /28 days/, `${title}: ${body}`);
    }
  }
});

test('one customer and one crate read as English in every line', () => {
  for (const kind of ['overdue', 'tally']) {
    for (const l of LINES[kind]) {
      const { title, body } = renderLine(l, { customers: 1, crates: 1, days: 30, limit: 28 });
      const text = `${title}. ${body}`;
      assert.doesNotMatch(text, /1 customer (still )?hold\b/i, text);
      assert.doesNotMatch(text, /1 crate (have|are)\b/i, text);
      assert.doesNotMatch(text, /1 customer have\b/i, text);
      assert.doesNotMatch(text, /undefined|\{/, text);
    }
  }
});

test('a statement for a past month does not call its closing count "now"', () => {
  let b = book2();
  b = addStop(b, stop('s1', 'cafe', '2026-11-20', [['milk', 10, 0]]), TODAY);
  b = addStop(b, stop('s2', 'cafe', '2026-12-02', [['milk', 6, 0]]), TODAY);
  const text = statementText(statement(b, 'cafe', '2026-11-01', '2026-11-30'), {
    business: '',
    customer: 'Corner Cafe',
  });
  assert.match(text, /held at end 10/);
  assert.doesNotMatch(text, /now/);
});

test("three years of a busy round still fit in the app's own backup limit", () => {
  const text = exportBackup(longBook(55_000), DEFAULT_SETTINGS, 1);
  assert.ok(text.length < BACKUP_MAX_BYTES / 2, `${text.length}`);
  assert.equal(parseBackup(text).ok, true);
});

test('the round list of 500 customers with 20,000 lines is worked out quickly', () => {
  const b = longBook(20_000, 500);
  const from = performance.now();
  assert.equal(holdings(b).length, 500);
  const took = performance.now() - from;
  assert.ok(took < 400, `${took.toFixed(0)} ms`);
});

test('the total on the round leaves over-returns out instead of hiding crates behind them', () => {
  let b = book2();
  b = addStop(
    b,
    stop('s1', 'cafe', '2026-12-20', [
      ['milk', 5, 0],
      ['bread', 0, 2],
    ]),
    TODAY,
  );
  b = addStop(b, stop('s2', 'deli', '2026-12-20', [['milk', 0, 4]]), TODAY);
  assert.deepEqual(outNow(holdings(b)), { crates: 5, customers: 1 });
});

test('a stop that brings a negative count closer to zero is not questioned', () => {
  const b = addStop(book2(), stop('s1', 'cafe', '2026-12-20', [['milk', 0, 4]]), TODAY);
  assert.deepEqual(checkStop(b, stop('s2', 'cafe', TODAY, [['milk', 2, 0]])), []);
  assert.equal(checkStop(b, stop('s3', 'cafe', TODAY, [['milk', 2, 3]])).length, 1);
});
