import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rank, unitCost, casesFor, bestBy, answerFlips, servingCost, priceChange, supplierCount } from '../src/domain/compare.ts';

const q = (id, supplier, priceMinor, count, size, unit, yieldPct = 100) => ({ id, supplier, priceMinor, pack: { count, size, unit }, yieldPct, at: 0, history: [] });
const item = (quotes, extra = {}) => ({ id: 'i', name: 'Chicken', dim: 'weight', basis: 'lb', need: null, serving: null, quotes, createdAt: 0, ...extra });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);

test('cost per usable unit divides by pack and yield (hand-checked)', () => {
  near(unitCost(q('a', 'A', 7600, 1, 40, 'lb'), 'lb'), 190); // $76 / 40 lb
  near(unitCost(q('a', 'A', 7600, 1, 40, 'lb', 80), 'lb'), 237.5); // 32 usable lb
  near(unitCost(q('a', 'A', 1000, 1, 10, 'kg'), 'lb'), 45.359237);
});

test('ranking puts the cheapest usable unit first even when its sticker price is highest', () => {
  const r = rank(item([q('a', 'A', 2200, 1, 10, 'lb'), q('b', 'B', 7600, 1, 40, 'lb'), q('c', 'C', 7000, 1, 40, 'lb', 70)]), 'unit');
  assert.deepEqual(r.map((x) => x.quote.id), ['b', 'a', 'c']);
  assert.equal(r[0].delta, 0);
  near(r[1].delta, 30);
  near(r[2].value, 250);
});

test('whole cases: a small need flips the answer', () => {
  const quotes = [q('bulk', 'B', 7600, 1, 40, 'lb'), q('small', 'S', 2200, 1, 10, 'lb')];
  const it = item(quotes, { need: 12 });
  assert.equal(casesFor(quotes[0], 12, 'lb'), 1);
  assert.equal(casesFor(quotes[1], 12, 'lb'), 2);
  assert.equal(bestBy(it, 'unit').quote.id, 'bulk');
  assert.equal(bestBy(it, 'need').quote.id, 'small');
  assert.equal(bestBy(it, 'need').value, 4400);
  assert.equal(answerFlips(it), true);
  assert.equal(answerFlips(item(quotes, { need: 40 })), false);
  assert.equal(answerFlips(item(quotes)), false);
});

test('floating point never adds a phantom case', () => {
  assert.equal(casesFor(q('a', 'A', 1, 3, 0.1, 'kg'), 0.3, 'kg'), 1);
  assert.equal(casesFor(q('a', 'A', 1, 1, 10, 'lb', 70), 7, 'lb'), 1);
  assert.equal(casesFor(q('a', 'A', 1, 1, 10, 'lb', 70), 7.01, 'lb'), 2);
});

test('ties share the first rung and keep a stable order', () => {
  const r = rank(item([q('b', 'Beta', 1000, 1, 10, 'lb'), q('a', 'Alpha', 1000, 1, 10, 'lb')]), 'unit');
  assert.deepEqual(r.map((x) => x.quote.supplier), ['Alpha', 'Beta']);
  assert.deepEqual(r.map((x) => x.best), [true, true]);
});

test('serving cost and price change', () => {
  near(servingCost(q('a', 'A', 7600, 1, 40, 'lb'), { size: 6, unit: 'oz' }), 71.25);
  const quote = { ...q('a', 'A', 1100, 1, 10, 'lb'), history: [{ priceMinor: 1000, pack: { count: 1, size: 10, unit: 'lb' }, yieldPct: 100, at: 0 }] };
  near(priceChange(quote), 0.1);
  const shrink = { ...q('a', 'A', 1000, 1, 8, 'lb'), history: quote.history };
  near(priceChange(shrink), 0.25); // same sticker price, smaller case
  assert.equal(priceChange(q('a', 'A', 1, 1, 1, 'lb')), null);
});

test('no quotes: no winner', () => {
  assert.deepEqual(rank(item([]), 'unit'), []);
  assert.equal(bestBy(item([]), 'unit'), null);
});

test('two packs from one supplier are not two suppliers', () => {
  const one = [q('a', 'A', 100, 1, 10, 'lb'), q('b', 'A', 200, 1, 25, 'lb')];
  assert.equal(supplierCount(item(one)), 1);
  assert.equal(supplierCount(item([...one, q('c', 'B', 100, 1, 10, 'lb')])), 2);
});
