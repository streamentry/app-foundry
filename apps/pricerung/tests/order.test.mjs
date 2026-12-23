import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildOrder, orderText, rivalOf } from '../src/domain/order.ts';

const q = (id, supplier, priceMinor, size) => ({ id, supplier, priceMinor, pack: { count: 1, size, unit: 'lb' }, yieldPct: 100, at: 0, history: [] });
const item = (id, need, quotes) => ({ id, name: id, dim: 'weight', basis: 'lb', need, serving: null, quotes, createdAt: 0 });
const items = [
  item('Onions', 50, [q('1', 'North', 2000, 50), q('2', 'South', 2600, 50)]),
  item('Butter', 30, [q('3', 'North', 12000, 36), q('4', 'South', 9000, 36)]),
  item('Salt', null, [q('5', 'North', 500, 5)]),
];

test('splits by cheapest and compares with one supplier for everything', () => {
  const o = buildOrder(items);
  assert.equal(o.total, 11000);
  assert.deepEqual(o.groups.map((g) => [g.supplier, g.total]), [['North', 2000], ['South', 9000]]);
  assert.deepEqual(o.single, [{ supplier: 'South', total: 11600, missing: 0 }, { supplier: 'North', total: 14000, missing: 0 }]);
  assert.equal(rivalOf(o).saving, 600);
});

test('a supplier missing an item is never presented as cheaper', () => {
  const o = buildOrder([...items, item('Rice', 25, [q('6', 'South', 1500, 25)])]);
  assert.deepEqual(o.single.map((s) => [s.supplier, s.missing]), [['South', 0], ['North', 1]]);
  assert.equal(rivalOf(o).saving, 600);
});

test('no full-coverage supplier: no saving claim', () => {
  const o = buildOrder([item('A', 1, [q('1', 'N', 100, 1)]), item('B', 1, [q('2', 'S', 100, 1)])]);
  assert.equal(rivalOf(o), null);
  assert.equal(o.total, 200);
});

test('unpriced needs are listed, not dropped', () => {
  const o = buildOrder([item('A', 1, [])]);
  assert.deepEqual(o.unpriced, ['A']);
  assert.equal(o.groups.length, 0);
  const mixed = buildOrder([...items, item('Rice', 1, [])]);
  assert.match(orderText(mixed, String), /No price yet: Rice/);
  assert.doesNotMatch(orderText(mixed, String, 'North'), /Rice/);
});

test('shared text names cases, packs and totals', () => {
  const text = orderText(buildOrder(items), (m) => `$${(m / 100).toFixed(2)}`);
  assert.match(text, /North/);
  assert.match(text, /1 case Onions, 50 lb/);
  assert.match(text, /\$90\.00/);
});

test('the saving is measured against another supplier, never the only one in the order', () => {
  const group = (supplier) => ({ supplier, lines: [], total: 100 });
  const single = [{ supplier: 'Mill', total: 100, missing: 0 }, { supplier: 'Harbor', total: 170, missing: 0 }, { supplier: 'Part', total: 20, missing: 1 }];
  const base = { total: 100, unpriced: [] };
  assert.deepEqual(rivalOf({ ...base, groups: [group('Mill')], single }), { supplier: 'Harbor', saving: 70 });
  assert.deepEqual(rivalOf({ ...base, groups: [group('Mill'), group('Part')], single }), { supplier: 'Mill', saving: 0 });
  assert.equal(rivalOf({ ...base, groups: [group('Mill')], single: single.slice(0, 1) }), null);
  assert.equal(rivalOf({ ...base, groups: [group('Mill'), group('Part')], single: single.slice(2) }), null);
});
