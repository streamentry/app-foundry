import test from 'node:test';
import assert from 'node:assert/strict';
import * as Ledger from '../src/domain/ledger.ts';
import { planNudge } from '../src/domain/nudges.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { heldAfter, statement, statementText, stopText } from '../src/domain/statement.ts';
import { span } from '../src/domain/periods.ts';
import { exportBackup, parseBackup, writeBackup } from '../src/domain/backup.ts';
import { readAmount } from '../src/domain/money.ts';
import { book2, longBook, stop, TODAY } from './kit.mjs';

const { addStop, checkStop, fleet, holdings, outNow, stopsOf, voidStop } = Ledger;
const at = (day, hour) => new Date(`${day}T00:00:00`).setHours(hour);
const plan = (book, over = {}) =>
  planNudge({
    book,
    now: at(TODAY, 15),
    settings: DEFAULT_SETTINGS,
    history: [],
    lastOpenDay: TODAY,
    usualHour: 10,
    permitted: true,
    ...over,
  });

/** Cafe holds 5 milk crates and is 2 trays over; deli is 8 milk crates over. */
function uneven() {
  let b = addStop(
    book2(),
    stop('s1', 'cafe', '2026-12-20', [
      ['milk', 5, 0],
      ['bread', 0, 2],
    ]),
    TODAY,
  );
  b = addStop(b, stop('s2', 'deli', '2026-12-20', [['milk', 0, 8]]), TODAY);
  return b;
}

test('the round, the reminder and the yard give one total when some customers are over', () => {
  const b = uneven();
  assert.deepEqual(outNow(holdings(b)), { crates: 5, customers: 1 });
  const n = plan(b);
  assert.equal(n.kind, 'tally');
  assert.deepEqual([n.values.crates, n.values.customers], [5, 1]);
  const [milk, bread] = fleet(b);
  assert.deepEqual([milk.out, milk.over, milk.yard], [5, 8, 195]);
  assert.deepEqual([bread.out, bread.over, bread.yard], [0, 2, null]);
});

test('a customer at plus five and minus five still counts as five out', () => {
  const b = addStop(
    book2(),
    stop('s1', 'cafe', '2026-12-20', [
      ['milk', 5, 0],
      ['bread', 0, 5],
    ]),
    TODAY,
  );
  assert.deepEqual(outNow(holdings(b)), { crates: 5, customers: 1 });
  assert.equal(plan(b).values.crates, 5);
  assert.equal(plan(b).values.customers, 1);
});

test('planning a reminder for 500 customers and 20,000 lines stays far from quadratic', () => {
  const b = longBook(20_000, 500);
  plan(b, { now: at('2025-01-02', 9), lastOpenDay: '2025-01-02' });
  const from = performance.now();
  const n = plan(b, { now: at('2025-01-02', 9), lastOpenDay: '2025-01-02' });
  const took = performance.now() - from;
  assert.equal(n.kind, 'overdue');
  assert.ok(took < 150, `${took.toFixed(0)} ms`);
});

test('planning goes through the whole book a fixed number of times, however many customers there are', () => {
  let passes = 0;
  class Lines extends Array {
    static get [Symbol.species]() {
      return Array;
    }
    filter(...args) {
      passes += 1;
      return super.filter(...args);
    }
    [Symbol.iterator]() {
      passes += 1;
      return super[Symbol.iterator]();
    }
  }
  const passesFor = (customers) => {
    const b = longBook(2_000, customers);
    const entries = Lines.from(b.entries);
    passes = 0;
    plan({ ...b, entries }, { now: at('2024-06-02', 9), lastOpenDay: '2024-06-02' });
    return passes;
  };
  assert.ok(passesFor(4) > 0, 'passes are counted');
  assert.equal(passesFor(400), passesFor(4));
});

test('the statement text leaves private notes out', () => {
  const b = addStop(
    book2(),
    stop('s1', 'cafe', TODAY, [['milk', 3, 1]], 'owes me, slow payer'),
    TODAY,
  );
  const s = statement(b, 'cafe', '2026-12-01', TODAY);
  assert.doesNotMatch(
    statementText(s, { business: 'Hill Dairy', customer: 'Corner Cafe' }),
    /owes|payer/,
  );
  assert.doesNotMatch(JSON.stringify(s), /owes/, 'the note does not even reach the statement');
});

test('one stop as text: who, when, what moved and what is held after it, without the note', () => {
  let b = addStop(
    book2(),
    stop('s1', 'cafe', '2026-12-01', [
      ['milk', 10, 0],
      ['bread', 4, 0],
    ]),
    TODAY,
  );
  b = addStop(b, stop('s2', 'cafe', '2026-12-08', [['milk', 6, 4, 1]], 'slow payer'), TODAY);
  b = addStop(b, stop('s3', 'cafe', '2026-12-15', [['milk', 20, 0]]), TODAY);
  const second = stopsOf(b, 'cafe').find((s) => s.stopId === 's2');
  assert.deepEqual(heldAfter(b, second), { milk: 11 }, 'later stops do not count');
  assert.equal(
    stopText(b, second, { business: 'Hill Dairy', customer: 'Corner Cafe' }),
    'Hill Dairy\nCrate slip for Corner Cafe\n2026-12-08\n\nMilk crate: out 6, back 4, lost 1, holds 11 after this stop\n',
  );
  assert.doesNotMatch(stopText(b, second, { business: ' ', customer: 'Corner Cafe' }), /^\s/);
  const without = voidStop(b, 's1', 9);
  assert.deepEqual(heldAfter(without, second), { milk: 1 }, 'a voided stop does not count');
});

test('a stop dated after today, because the clock moved back, is still in the statement', () => {
  const b = addStop(book2(), stop('s1', 'cafe', '2026-12-28', [['milk', 3, 0]]), '2026-12-28');
  for (const period of ['this_month', 'all_time']) {
    const { from, to } = span(period, TODAY, b, 'cafe');
    assert.equal(to, '2026-12-28', period);
    assert.equal(statement(b, 'cafe', from, to).rows[0].closing, 3);
  }
  assert.equal(span('this_month', TODAY, voidStop(b, 's1', 1), 'cafe').to, TODAY);
  assert.equal(span('last_month', TODAY, b, 'cafe').to, '2026-11-30');
});

test('a backup restore would refuse is not written, counting bytes as the file does', () => {
  const b = Ledger.saveCustomer(book2(), {
    id: 'x',
    name: 'Caf\u00e9 \ud83c\udf5e \u0110\u1ea1i',
    note: '',
    retired: false,
    createdAt: 3,
  });
  const text = exportBackup(b, DEFAULT_SETTINGS, 1);
  const bytes = Buffer.byteLength(text);
  assert.ok(bytes > text.length);
  assert.deepEqual(writeBackup(b, DEFAULT_SETTINGS, 1), { ok: true, text });
  assert.equal(writeBackup(b, DEFAULT_SETTINGS, 1, bytes).ok, true);
  assert.deepEqual(writeBackup(b, DEFAULT_SETTINGS, 1, bytes - 1), {
    ok: false,
    reason: 'too_large',
  });
  assert.equal(parseBackup(text).ok, true);
});

test('a comma that could be thousands is refused, not guessed', () => {
  assert.equal(readAmount('1,000', 'KWD'), undefined);
  assert.equal(readAmount('1.000', 'KWD'), 1000, 'the form the app itself shows');
  assert.equal(readAmount('1,25', 'KWD'), 1250);
  assert.equal(readAmount('1,000', 'EUR'), undefined);
  assert.equal(readAmount('1.000', 'EUR'), undefined);
  assert.equal(readAmount('1,000', 'JPY'), undefined);
  assert.equal(readAmount('1.000', 'JPY'), undefined);
  assert.equal(readAmount('4,50', 'EUR'), 450);
});

test('a slip that only brings crates back is still checked', () => {
  assert.equal(checkStop(uneven(), stop('x', 'deli', TODAY, [['milk', 0, 1]])).length, 1);
});
