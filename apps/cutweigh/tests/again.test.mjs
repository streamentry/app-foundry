/** Using a test again, and comparing tests of one item. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byWeight } from '../src/domain/costs.ts';
import { bookOf, historyOf, itemKey } from '../src/domain/items.ts';
import { reuse } from '../src/domain/reuse.ts';
import { line, must, POUND, shut } from './kit.mjs';

const value = (s) => must(s).value;

test('a new delivery from an old test: same shares, new break-even', () => {
  const { test: t, loss } = value(reuse(shut(), 15_000, 13_000));
  assert.deepEqual(
    t.lines.map((l) => l.weight),
    [7_500, 3_000, 2_250, 1_500],
  );
  assert.equal(loss, 750);
  assert.equal(value(byWeight(t)).perUnit, 1_195);
});

test('rounded parts add back up to the gram', () => {
  for (const weight of [1, 7, 9_999, 14_237, 333_333, 9_999_999]) {
    const { test: t, loss } = value(reuse(shut({ weight: 9_731 }), weight, 100));
    assert.equal(
      t.lines.reduce((s, l) => s + l.weight, loss),
      weight,
    );
  }
});

test('an open test, or one with too much weighed out, has no shares to give', () => {
  assert.equal(reuse(shut({ status: 'open' }), 1_000, 1).why, 'not-closed');
  assert.equal(reuse(shut({ weight: 9_000 }), 1_000, 1).why, 'too-much-out');
  assert.equal(reuse(shut({ lines: [] }), 1_000, 1).why, 'nothing-weighed');
});

const run = [
  shut({ id: 'a', date: '2026-10-01', supplier: 'Hollis', createdAt: 1 }),
  shut({ id: 'b', date: '2026-11-01', supplier: ' hollis', cost: 8_500, createdAt: 2 }),
  shut({
    id: 'c',
    item: ' lamb  SHOULDER ',
    date: '2026-12-01',
    supplier: 'Marsh',
    createdAt: 3,
    lines: [line('cut', 'Roast', 8_000, 1_450)],
  }),
];

test('items are matched without case and stray spaces', () => {
  assert.equal(itemKey(' Lamb  Shoulder '), itemKey('lamb shoulder'));
  assert.notEqual(itemKey('Lamb'), itemKey('Lam'));
  const book = bookOf([...run, shut({ id: 'd', item: 'Brisket' })]);
  assert.deepEqual(
    book.items.map((i) => [i.name, i.closed.map((t) => t.id)]),
    [
      ['Brisket', ['d']],
      ['lamb  SHOULDER', ['c', 'b', 'a']],
    ],
  );
});

test('open tickets come first, the one touched last on top', () => {
  const open = (id, touchedOn, createdAt) =>
    shut({ id, status: 'open', closedOn: null, touchedOn, createdAt });
  const { open: list, items } = bookOf([
    open('x', '2026-12-01', 1),
    open('y', '2026-12-03', 2),
    run[0],
  ]);
  assert.deepEqual(
    list.map((t) => t.id),
    ['y', 'x'],
  );
  assert.equal(items.length, 1);
});

test('yield and cost over time, with the change from the test before', () => {
  const h = historyOf(run);
  assert.deepEqual(
    h.rows.map((r) => [r.test.id, value(r.yield), value(r.cost), r.change]),
    [
      ['c', 800, 1_000, { yield: 100, cost: -214 }],
      ['b', 700, 1_214, { yield: 0, cost: 71 }],
      ['a', 700, 1_143, null],
    ],
  );
  assert.deepEqual([h.best?.id, h.worst?.id], ['c', 'b'], 'of two equals, the newer');
});

test('per supplier, from summed weights and not from averaged percentages', () => {
  const { suppliers } = historyOf(run);
  assert.deepEqual(
    suppliers.map((s) => [s.name, s.tests, value(s.yield), value(s.cost)]),
    [
      ['Marsh', 1, 800, 1_000],
      ['hollis', 2, 700, 1_179],
    ],
  );
});

test('one test, or equal tests, have no best and worst', () => {
  assert.deepEqual([historyOf([run[0]]).best, historyOf([run[0]]).worst], [null, null]);
  assert.equal(historyOf([run[0], run[1]]).best, null);
});

test('costs in another currency are not compared, pounds and kilos are', () => {
  const euro = { ...run[1], money: { ...POUND, symbol: '€' } };
  const h = historyOf([run[0], euro]);
  assert.equal(value(h.rows[0].cost), 1_214);
  assert.deepEqual(h.rows[1].cost, { ok: false, why: 'other-money' });
  assert.deepEqual(h.rows[0].change, { yield: 0, cost: null });
  assert.deepEqual(h.suppliers[0].cost, { ok: false, why: 'other-money' });
  const lb = historyOf([run[0], { ...run[1], unit: 'lb' }]);
  assert.equal(value(lb.rows[1].cost), 518, '11.43 per kg is 5.18 per lb');
});
