import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addStop,
  holding,
  LedgerError,
  saveCustomer,
  saveType,
  voidStop,
} from '../src/domain/ledger.ts';
import {
  bump,
  clampCount,
  EMPTY_SLIP,
  lineOf,
  lastDrop,
  moved,
  sameAsLast,
  padDigit,
  setCount,
  slipRows,
  toStop,
  touch,
  touchesFor,
  touchesToBook,
} from '../src/domain/door.ts';
import { span } from '../src/domain/periods.ts';
import { book2, stop, TODAY } from './kit.mjs';

const made = (over = {}) => {
  let n = 0;
  return {
    stopId: 'new',
    customerId: 'cafe',
    today: TODAY,
    at: 5,
    newId: () => `line-${(n += 1)}`,
    ...over,
  };
};

test('a tap adds one, minus takes one, and a count never leaves 0 to 9999', () => {
  let s = bump(EMPTY_SLIP, 'milk', 'out', 1);
  s = bump(s, 'milk', 'out', 1);
  s = bump(s, 'milk', 'out', -1);
  assert.deepEqual(lineOf(s, 'milk'), { out: 1, back: 0, lost: 0 });
  s = bump(bump(s, 'milk', 'out', -1), 'milk', 'out', -1);
  assert.equal(lineOf(s, 'milk').out, 0);
  assert.equal(lineOf(bump(setCount(s, 'milk', 'out', 9999), 'milk', 'out', 1), 'milk').out, 9999);
  assert.equal(clampCount(Number.NaN), 0);
  assert.equal(clampCount(3.7), 3);
  assert.equal(moved(EMPTY_SLIP), 0, 'the empty slip was not changed');
});

test('the pad replaces the old count with the first digit and stops at four digits', () => {
  assert.equal(padDigit(12, 4, true), 4);
  assert.equal(padDigit(4, 0, false), 40);
  assert.equal(padDigit(9999, 1, false), 9999);
  assert.equal(padDigit(0, 0, false), 0);
});

test('each row shows what the customer holds now and will hold', () => {
  const b = addStop(book2(), stop('s1', 'cafe', '2026-12-20', [['milk', 14, 0]]), TODAY);
  let s = setCount(EMPTY_SLIP, 'milk', 'out', 6);
  s = setCount(s, 'milk', 'back', 2);
  s = setCount(s, 'milk', 'lost', 1);
  const [milk, bread] = slipRows(b, 'cafe', s);
  assert.deepEqual([milk.held, milk.after, milk.canOut], [14, 17, true]);
  assert.deepEqual([bread.held, bread.after], [0, 0]);
});

test('a retired type stays on the slip only while held, and takes no more out', () => {
  let b = addStop(book2(), stop('s1', 'cafe', '2026-12-20', [['bread', 2, 0]]), TODAY);
  b = saveType(b, { ...b.types[1], retired: true });
  assert.deepEqual(
    slipRows(b, 'cafe', EMPTY_SLIP).map((r) => [r.type.id, r.canOut]),
    [
      ['milk', true],
      ['bread', false],
    ],
  );
  assert.deepEqual(
    slipRows(b, 'deli', EMPTY_SLIP).map((r) => r.type.id),
    ['milk'],
  );
  b = saveCustomer(b, { ...b.customers[0], retired: true });
  assert.ok(slipRows(b, 'cafe', EMPTY_SLIP).every((r) => !r.canOut));
});

test('a slip becomes a stop the ledger accepts, dated today unless backdated', () => {
  let s = setCount(EMPTY_SLIP, 'milk', 'out', 3);
  s = setCount(s, 'bread', 'back', 0);
  const input = toStop(s, made());
  assert.equal(input.day, TODAY);
  assert.deepEqual(input.lines, [{ id: 'line-1', typeId: 'milk', out: 3, back: 0, lost: 0 }]);
  assert.deepEqual(holding(addStop(book2(), input, TODAY), 'cafe'), { milk: 3 });
  assert.equal(toStop({ ...s, day: '2026-12-01' }, made()).day, '2026-12-01');
  assert.throws(
    () => addStop(book2(), toStop({ ...s, day: '2026-12-25' }, made()), TODAY),
    (e) => e instanceof LedgerError && e.code === 'future_day',
  );
});

const line = (out, back, lost = 0) => ({ out, back, lost });

test('touches: a tap per crate, or a long press with digits and Set', () => {
  assert.equal(touchesToBook([line(1, 1), line(1, 1)]), 6);
  assert.equal(touchesToBook([line(2, 1), line(2, 1)]), 8);
  assert.equal(touchesToBook([line(2, 2), line(2, 2)]), 10, 'over the claim: eight crates');
  assert.equal(touchesFor(3), 3);
  assert.equal(touchesFor(12), 4);
  assert.equal(touchesToBook([line(12, 10), line(6, 4)]), 16);
  assert.equal(
    touchesToBook([line(12, 10), line(6, 4)], [12, 6]),
    10,
    'Same as last fills Out in one touch',
  );
  assert.equal(touchesToBook([line(12, 0), line(6, 0)], [12, 6]), 3);
  assert.equal(touchesToBook([line(13, 0)], [12]), 4, 'one more than last time');
  assert.equal(touchesToBook([line(1, 0)], [40]), 3, 'never worse than not using it');
});

/** The one speed claim the project makes. Every document that makes it uses these words. */
const CLAIM =
  '8 touches or fewer when up to six crates move in total, or when the drop repeats the last delivery and up to five crates come back';

test('the speed claim holds for every split it covers, and the documents use its exact words', () => {
  for (let a = 0; a <= 6; a += 1)
    for (let b = 0; a + b <= 6; b += 1)
      for (let c = 0; a + b + c <= 6; c += 1)
        for (let d = 0; a + b + c + d <= 6; d += 1)
          assert.ok(touchesToBook([line(a, b), line(c, d)]) <= 8, `${a} ${b} ${c} ${d}`);
  for (const drop of [1, 7, 48, 9999])
    for (let b = 0; b <= 5; b += 1)
      assert.ok(
        touchesToBook([line(drop, b), line(drop, 5 - b)], [drop, drop]) <= 8,
        `${drop} ${b}`,
      );
  for (const file of ['BRIEF.md', 'DESIGN.md', 'QA.md', 'QA-checklist.md']) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\s+/g, ' ');
    assert.ok(text.includes(CLAIM), file);
    assert.doesNotMatch(text, /8 taps/, file);
  }
});

test('Same as last fills Out from the last delivery that still counts and leaves the rest alone', () => {
  let b = addStop(
    book2(),
    stop('s1', 'cafe', '2026-12-01', [
      ['milk', 12, 0],
      ['bread', 6, 0],
    ]),
    TODAY,
  );
  b = addStop(b, stop('s2', 'cafe', '2026-12-08', [['milk', 99, 0]]), TODAY);
  b = voidStop(b, 's2', 1);
  b = addStop(b, stop('s3', 'cafe', '2026-12-10', [['milk', 0, 5]]), TODAY);
  assert.deepEqual(
    lastDrop(b, 'cafe'),
    { milk: 12, bread: 6 },
    'a voided stop and a pure collection are passed over',
  );
  const s = sameAsLast(
    setCount(setCount(EMPTY_SLIP, 'milk', 'back', 4), 'bread', 'out', 1),
    lastDrop(b, 'cafe'),
  );
  assert.deepEqual(lineOf(s, 'milk'), { out: 12, back: 4, lost: 0 });
  assert.equal(lineOf(s, 'bread').out, 6);
  const only = sameAsLast(setCount(EMPTY_SLIP, 'bread', 'out', 3), { milk: 2 });
  assert.equal(lineOf(only, 'bread').out, 0, 'the drop is the same, not added to');
  assert.equal(lastDrop(b, 'deli'), null);
  const retired = saveType(b, { ...b.types[0], retired: true });
  assert.deepEqual(lastDrop(retired, 'cafe'), { bread: 6 });
  const gone = saveCustomer(b, { ...b.customers[0], retired: true });
  assert.equal(lastDrop(gone, 'cafe'), null);
});

test('a slip belongs to the day its first crate was counted', () => {
  const s = touch(setCount(EMPTY_SLIP, 'milk', 'out', 1), '2026-12-24');
  assert.equal(s.day, '2026-12-24');
  assert.equal(
    touch(setCount(s, 'milk', 'out', 2), '2026-12-25').day,
    '2026-12-24',
    'after midnight',
  );
  assert.equal(
    touch({ ...EMPTY_SLIP, day: '2026-12-01' }, '2026-12-24').day,
    '2026-12-01',
    'a chosen day stays',
  );
  assert.equal(
    touch(setCount(s, 'milk', 'out', 0), '2026-12-24').day,
    null,
    'an emptied slip lets go of today',
  );
});

test('a count made before the customer or type was retired stays on the slip to be taken off', () => {
  const slip = setCount(EMPTY_SLIP, 'bread', 'out', 3);
  const b = saveType(book2(), { ...book2().types[1], retired: true });
  const row = slipRows(b, 'cafe', slip).find((r) => r.type.id === 'bread');
  assert.deepEqual([row.canOut, row.after], [false, 3]);
});

test('statement periods: this month to today, the whole of last month, or from the first line', () => {
  let b = addStop(book2(), stop('s0', 'cafe', '2026-09-30', [['milk', 1, 0]]), TODAY);
  b = addStop(b, stop('s1', 'deli', '2026-01-05', [['milk', 1, 0]]), TODAY);
  assert.deepEqual(span('this_month', TODAY, b, 'cafe'), { from: '2026-12-01', to: TODAY });
  assert.deepEqual(span('last_month', TODAY, b, 'cafe'), { from: '2026-11-01', to: '2026-11-30' });
  assert.deepEqual(span('last_month', '2027-01-31', b, 'cafe'), {
    from: '2026-12-01',
    to: '2026-12-31',
  });
  assert.deepEqual(span('last_month', '2028-03-31', b, 'cafe'), {
    from: '2028-02-01',
    to: '2028-02-29',
  });
  assert.deepEqual(span('all_time', TODAY, b, 'cafe'), { from: '2026-09-30', to: TODAY });
  assert.deepEqual(span('all_time', TODAY, book2(), 'cafe'), { from: TODAY, to: TODAY });
});
