import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_BOOK,
  LedgerError,
  saveType,
  saveCustomer,
  addStop,
  checkStop,
  voidStop,
  holding,
  holdings,
  oldestOutDay,
  overdue,
  fleet,
  heldValue,
  stopsOf,
} from '../src/domain/ledger.ts';
import { book2, stop, TODAY } from './kit.mjs';

const code = (fn) => {
  try {
    fn();
  } catch (e) {
    assert.ok(e instanceof LedgerError, String(e));
    return e.code;
  }
  return null;
};

test('a stop adds what went out and takes off what came back', () => {
  let b = book2();
  b = addStop(
    b,
    stop('s1', 'cafe', '2026-12-01', [
      ['milk', 10, 0],
      ['bread', 4, 0],
    ]),
    TODAY,
  );
  b = addStop(b, stop('s2', 'cafe', '2026-12-03', [['milk', 8, 6]]), TODAY);
  assert.deepEqual(holding(b, 'cafe'), { milk: 12, bread: 4 });
  assert.deepEqual(holding(b, 'deli'), {});
});

test('lost crates leave the customer balance and count as lost in the fleet', () => {
  let b = book2();
  b = addStop(b, stop('s1', 'cafe', '2026-12-01', [['milk', 10, 0]]), TODAY);
  b = addStop(b, stop('s2', 'cafe', '2026-12-05', [['milk', 0, 3, 2]]), TODAY);
  assert.deepEqual(holding(b, 'cafe'), { milk: 5 });
  const milk = fleet(b).find((f) => f.typeId === 'milk');
  assert.equal(milk.out, 5);
  assert.equal(milk.lost, 2);
  assert.equal(milk.owned, 200);
  assert.equal(milk.yard, 193);
  assert.equal(fleet(b).find((f) => f.typeId === 'bread').yard, null);
});

test('a voided stop no longer counts, and cannot be voided twice', () => {
  let b = book2();
  b = addStop(b, stop('s1', 'cafe', '2026-12-01', [['milk', 10, 0]]), TODAY);
  b = voidStop(b, 's1', 5);
  assert.deepEqual(holding(b, 'cafe'), {});
  assert.equal(b.entries.length, 1, 'the line is kept for the record');
  assert.equal(
    code(() => voidStop(b, 's1', 6)),
    'stop_not_found',
  );
  assert.equal(stopsOf(b, 'cafe')[0].voidedAt, 5);
});

test('rejects bad stops with a named reason', () => {
  const b = book2();
  assert.equal(
    code(() => addStop(b, stop('s', 'nobody', '2026-12-01', [['milk', 1, 0]]), TODAY)),
    'customer_not_found',
  );
  assert.equal(
    code(() => addStop(b, stop('s', 'cafe', '2026-12-01', [['kegs', 1, 0]]), TODAY)),
    'type_not_found',
  );
  assert.equal(
    code(() => addStop(b, stop('s', 'cafe', '2026-12-01', [['milk', 0, 0]]), TODAY)),
    'empty_stop',
  );
  assert.equal(
    code(() => addStop(b, stop('s', 'cafe', '2026-12-01', []), TODAY)),
    'empty_stop',
  );
  assert.equal(
    code(() => addStop(b, stop('s', 'cafe', '2026-12-01', [['milk', 1.5, 0]]), TODAY)),
    'bad_count',
  );
  assert.equal(
    code(() => addStop(b, stop('s', 'cafe', '2026-12-01', [['milk', -1, 0]]), TODAY)),
    'bad_count',
  );
  assert.equal(
    code(() => addStop(b, stop('s', 'cafe', '2026-12-01', [['milk', 10000, 0]]), TODAY)),
    'bad_count',
  );
  assert.equal(
    code(() => addStop(b, stop('s', 'cafe', '2026-12-25', [['milk', 1, 0]]), TODAY)),
    'future_day',
  );
  assert.equal(
    code(() => addStop(b, stop('s', 'cafe', '2026-02-30', [['milk', 1, 0]]), TODAY)),
    'bad_day',
  );
  assert.equal(
    code(() =>
      addStop(
        b,
        stop('s', 'cafe', '2026-12-01', [
          ['milk', 1, 0],
          ['milk', 2, 0],
        ]),
        TODAY,
      ),
    ),
    'duplicate_type',
  );
  const once = addStop(b, stop('s', 'cafe', '2026-12-01', [['milk', 1, 0]]), TODAY);
  assert.equal(
    code(() => addStop(once, stop('s', 'cafe', '2026-12-02', [['milk', 1, 0]]), TODAY)),
    'duplicate_stop',
  );
});

test('lines of zero are dropped from a stop that has other lines', () => {
  let b = book2();
  b = addStop(
    b,
    stop('s1', 'cafe', '2026-12-01', [
      ['milk', 2, 0],
      ['bread', 0, 0],
    ]),
    TODAY,
  );
  assert.equal(b.entries.length, 1);
});

test('a retired customer or type takes returns but no new crates', () => {
  let b = book2();
  b = addStop(b, stop('s1', 'cafe', '2026-12-01', [['milk', 5, 0]]), TODAY);
  b = saveCustomer(b, { ...b.customers.find((c) => c.id === 'cafe'), retired: true });
  assert.equal(
    code(() => addStop(b, stop('s2', 'cafe', '2026-12-02', [['milk', 1, 0]]), TODAY)),
    'retired_no_out',
  );
  b = addStop(b, stop('s3', 'cafe', '2026-12-02', [['milk', 0, 5]]), TODAY);
  assert.deepEqual(holding(b, 'cafe'), {});
  let c = book2();
  c = saveType(c, { ...c.types.find((t) => t.id === 'milk'), retired: true });
  assert.equal(
    code(() => addStop(c, stop('s4', 'deli', '2026-12-02', [['milk', 1, 0]]), TODAY)),
    'retired_no_out',
  );
});

test('warns, without refusing, when more comes back than the book says is held', () => {
  let b = book2();
  b = addStop(b, stop('s1', 'cafe', '2026-12-01', [['milk', 5, 0]]), TODAY);
  const s = stop('s2', 'cafe', '2026-12-02', [
    ['milk', 2, 9],
    ['bread', 0, 1],
  ]);
  assert.deepEqual(checkStop(b, s), [
    { typeId: 'milk', held: 5, after: -2 },
    { typeId: 'bread', held: 0, after: -1 },
  ]);
  b = addStop(b, s, TODAY);
  assert.deepEqual(holding(b, 'cafe'), { milk: -2, bread: -1 });
  assert.deepEqual(checkStop(b, stop('s3', 'cafe', '2026-12-03', [['milk', 3, 0]])), []);
});

test('names must be unique, trimmed and not empty', () => {
  const b = book2();
  assert.equal(
    code(() =>
      saveCustomer(b, { id: 'x', name: '  corner CAFE ', note: '', retired: false, createdAt: 9 }),
    ),
    'duplicate_name',
  );
  assert.equal(
    code(() => saveCustomer(b, { id: 'x', name: '   ', note: '', retired: false, createdAt: 9 })),
    'empty_name',
  );
  assert.equal(
    code(() =>
      saveType(b, {
        id: 'x',
        name: 'Milk crate',
        depositMinor: null,
        owned: null,
        retired: false,
        createdAt: 9,
      }),
    ),
    'duplicate_name',
  );
  assert.equal(
    code(() =>
      saveType(b, {
        id: 'x',
        name: 'Keg',
        depositMinor: -1,
        owned: null,
        retired: false,
        createdAt: 9,
      }),
    ),
    'bad_deposit',
  );
  assert.equal(
    code(() =>
      saveType(b, {
        id: 'x',
        name: 'Keg',
        depositMinor: 3000,
        owned: 1.5,
        retired: false,
        createdAt: 9,
      }),
    ),
    'bad_owned',
  );
  const renamed = saveCustomer(b, { ...b.customers[0], name: ' Corner Café ' });
  assert.equal(renamed.customers[0].name, 'Corner Café');
  assert.equal(b.customers[0].name, 'Corner Cafe', 'the old book is not changed');
  assert.equal(EMPTY_BOOK.customers.length, 0);
});

test('returns come off the oldest crates first', () => {
  let b = book2();
  b = addStop(b, stop('s1', 'cafe', '2026-11-01', [['milk', 4, 0]]), TODAY);
  b = addStop(b, stop('s2', 'cafe', '2026-11-20', [['milk', 6, 0]]), TODAY);
  assert.equal(oldestOutDay(b, 'cafe', 'milk'), '2026-11-01');
  b = addStop(b, stop('s3', 'cafe', '2026-12-01', [['milk', 0, 3]]), TODAY);
  assert.equal(oldestOutDay(b, 'cafe', 'milk'), '2026-11-01', 'one of the first four is still out');
  b = addStop(b, stop('s4', 'cafe', '2026-12-02', [['milk', 0, 1]]), TODAY);
  assert.equal(oldestOutDay(b, 'cafe', 'milk'), '2026-11-20');
  b = addStop(b, stop('s5', 'cafe', '2026-12-03', [['milk', 0, 6]]), TODAY);
  assert.equal(oldestOutDay(b, 'cafe', 'milk'), null);
});

test('an over-return is used up by the next drop before anything counts as out', () => {
  let b = book2();
  b = addStop(b, stop('s1', 'cafe', '2026-12-01', [['milk', 0, 3]]), TODAY);
  b = addStop(b, stop('s2', 'cafe', '2026-12-05', [['milk', 2, 0]]), TODAY);
  assert.equal(oldestOutDay(b, 'cafe', 'milk'), null);
  b = addStop(b, stop('s3', 'cafe', '2026-12-08', [['milk', 4, 0]]), TODAY);
  assert.equal(oldestOutDay(b, 'cafe', 'milk'), '2026-12-08');
  assert.deepEqual(holding(b, 'cafe'), { milk: 3 });
});

test('stops entered out of order are read in day order', () => {
  let b = book2();
  b = addStop(b, stop('s2', 'cafe', '2026-12-10', [['milk', 0, 5]]), TODAY);
  b = addStop(b, stop('s1', 'cafe', '2026-12-01', [['milk', 5, 0]]), TODAY);
  assert.equal(oldestOutDay(b, 'cafe', 'milk'), null);
  assert.deepEqual(
    stopsOf(b, 'cafe').map((s) => s.stopId),
    ['s2', 's1'],
    'history is newest first',
  );
});

test('the round list shows every customer, longest wait first', () => {
  let b = book2();
  b = addStop(b, stop('s1', 'cafe', '2026-12-10', [['milk', 3, 0]]), TODAY);
  b = addStop(
    b,
    stop('s2', 'deli', '2026-11-02', [
      ['bread', 2, 0],
      ['milk', 1, 0],
    ]),
    TODAY,
  );
  const rows = holdings(b);
  assert.deepEqual(
    rows.map((r) => [r.customerId, r.total, r.oldestDay]),
    [
      ['deli', 3, '2026-11-02'],
      ['cafe', 3, '2026-12-10'],
    ],
  );
  assert.deepEqual(
    overdue(b, TODAY, 28).map((r) => [r.customerId, r.days]),
    [['deli', 52]],
  );
  assert.deepEqual(
    overdue(b, TODAY, 14).map((r) => r.customerId),
    ['deli', 'cafe'],
  );
  assert.deepEqual(overdue(b, TODAY, 60), []);
});

test('customers holding nothing come last, by name, and retired ones only while they hold crates', () => {
  let b = book2();
  b = saveCustomer(b, { id: 'zed', name: 'Abbey Bar', note: '', retired: false, createdAt: 3 });
  b = addStop(b, stop('s1', 'deli', '2026-12-10', [['milk', 3, 0]]), TODAY);
  assert.deepEqual(
    holdings(b).map((r) => r.customerId),
    ['deli', 'zed', 'cafe'],
  );
  b = saveCustomer(b, { ...b.customers.find((c) => c.id === 'cafe'), retired: true });
  assert.deepEqual(
    holdings(b).map((r) => r.customerId),
    ['deli', 'zed'],
  );
  b = saveCustomer(b, { ...b.customers.find((c) => c.id === 'deli'), retired: true });
  assert.deepEqual(
    holdings(b).map((r) => r.customerId),
    ['deli', 'zed'],
    'a retired customer with crates still shows',
  );
});

test('held value uses the deposit of priced types and says what has no price', () => {
  let b = book2();
  b = addStop(
    b,
    stop('s1', 'cafe', '2026-12-10', [
      ['milk', 3, 0],
      ['bread', 2, 0],
    ]),
    TODAY,
  );
  b = addStop(b, stop('s2', 'deli', '2026-12-10', [['milk', 0, 2]]), TODAY);
  assert.deepEqual(heldValue(b, 'cafe'), { minor: 1350, unpriced: 2 });
  assert.deepEqual(
    heldValue(b, 'deli'),
    { minor: 0, unpriced: 0 },
    'an over-return is not a negative value',
  );
  assert.deepEqual(heldValue(b), { minor: 1350, unpriced: 2 });
});
