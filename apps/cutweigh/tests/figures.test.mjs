import assert from 'node:assert/strict';
import { test } from 'node:test';
import { barOf } from '../src/domain/bar.ts';
import {
  byValue,
  byWeight,
  neededMove,
  neededPrices,
  underBreakEven,
} from '../src/domain/costs.ts';
import { figures, merged, perUnit } from '../src/domain/figures.ts';
import { line, must, shoulder, shut, test1 } from './kit.mjs';

const value = (s) => must(s).value;

test('the ticket: weighed out, left on the block, yield, cost per saleable kilo', () => {
  const f = figures(shoulder());
  assert.deepEqual([f.out, f.left, f.over, f.loss], [9_500, 500, false, null]);
  assert.deepEqual(f.grams, { cut: 7_000, byproduct: 1_500, waste: 1_000 });
  assert.equal(f.saleable, 8_500);
  assert.equal(value(f.yield), 850);
  assert.equal(f.sales, 9_750);
  assert.equal(value(f.costPerSaleable), 941);
});

test('closing turns what is left into loss', () => {
  assert.equal(figures(shut()).loss, 500);
});

test('by-products that are given away are not saleable weight', () => {
  const t = test1({ lines: [line('cut', 'Loin', 6_000, 900), line('byproduct', 'Fat', 2_000, 0)] });
  assert.equal(figures(t).saleable, 6_000);
  assert.equal(value(figures(t).yield), 600);
});

test('more weighed out than came in is flagged, not hidden', () => {
  const t = shoulder({ grams: 9_200 });
  const f = figures(t);
  assert.deepEqual([f.left, f.over], [-300, true]);
  assert.equal(figures({ ...t, status: 'closed' }).loss, -300);
});

test('an empty ticket says why there is no yield and no cost', () => {
  const f = figures(test1());
  assert.equal(f.left, 10_000);
  assert.deepEqual(f.yield, { ok: false, why: 'nothing-weighed' });
  assert.deepEqual(f.costPerSaleable, { ok: false, why: 'nothing-weighed' });
  const bin = figures(test1({ lines: [line('waste', 'Waste', 100)] }));
  assert.equal(value(bin.yield), 0);
  assert.deepEqual(bin.costPerSaleable, { ok: false, why: 'no-cuts' });
});

test('totals are summed first and divided last', () => {
  // Each line alone is worth 0.333 cents; three thousand of them are 999 cents, not 0.
  const lines = Array.from({ length: 3_000 }, () => line('cut', 'Dice', 1, 333));
  assert.equal(figures(test1({ lines })).sales, 999);
});

test('by weight: 80.00 less 3.00 for bones, over 7 kg, is 11.00', () => {
  const w = value(byWeight(shoulder()));
  assert.deepEqual([w.netCost, w.perUnit], [7_700, 1_100]);
  assert.deepEqual(
    w.cuts.map((c) => [c.line.name, c.margin, c.under]),
    [
      ['Roast', 241, false],
      ['Dice', 0, false],
    ],
  );
});

test('by weight: under break-even, and a cut without a price', () => {
  const t = test1({
    lines: [
      line('cut', 'Loin', 5_000, 2_000),
      line('cut', 'Neck', 3_000, 700),
      line('cut', 'Shin', 1_000),
    ],
  });
  const w = value(byWeight(t));
  assert.equal(w.perUnit, 889);
  assert.deepEqual(
    w.cuts.map((c) => [c.margin, c.under]),
    [
      [556, false],
      [-270, true],
      [null, false],
    ],
  );
  assert.deepEqual(
    underBreakEven(t, 'weight').map((u) => [u.line.name, u.breakEven]),
    [['Neck', 889]],
  );
});

test('by value: the parts add up to the cost, and each has its break-even', () => {
  const v = value(byValue(shoulder()));
  assert.deepEqual([v.sales, v.margin], [9_750, 179]);
  assert.deepEqual(
    v.parts.map((p) => [p.line.name, p.cost, p.breakEven, p.under]),
    [
      ['Roast', 5_949, 1_190, false],
      ['Dice', 1_805, 903, false],
      ['Bones', 246, 164, false],
    ],
  );
  assert.equal(
    v.parts.reduce((s, p) => s + p.cost, 0),
    8_000,
  );
  const dear = shoulder({ cost: 12_000 });
  assert.equal(value(byValue(dear)).margin, -231);
  assert.equal(underBreakEven(dear, 'value').length, 3);
});

test('no number where there is none: every empty denominator has a reason', () => {
  const why = (s) => (s.ok ? s.value : s.why);
  const noCuts = test1({ lines: [line('byproduct', 'Bones', 100, 200)] });
  const free = test1({ lines: [line('cut', 'Loin', 1_000, 0)] });
  const unpriced = test1({ lines: [line('cut', 'Loin', 1_000)] });
  const golden = test1({
    cost: 100,
    lines: [line('cut', 'Loin', 1_000, 900), line('byproduct', 'Hide', 1_000, 500)],
  });
  for (const f of [byWeight, byValue, (t) => neededPrices(t, 300), (t) => neededMove(t, 300)]) {
    assert.equal(why(f(test1())), 'nothing-weighed');
    assert.equal(why(f(noCuts)), 'no-cuts');
  }
  assert.equal(why(byValue(free)), 'no-prices');
  assert.equal(why(byValue(unpriced)), 'price-missing');
  assert.equal(why(neededMove(free, 0)), 'no-prices');
  assert.equal(why(byWeight(golden)), 'byproducts-exceed-cost');
  assert.equal(why(neededPrices(golden, 0)), 'byproducts-exceed-cost');
  assert.equal(value(byWeight(free)).cuts[0].margin, null, 'a price of zero has no margin');
  assert.deepEqual(underBreakEven(golden, 'weight'), []);
  assert.equal(
    value(byWeight(test1({ cost: 0, lines: [line('cut', 'Loin', 1_000, 900)] }))).perUnit,
    0,
  );
});

test('nothing on any page is NaN, infinite or a fraction', () => {
  const seen = [];
  const walk = (v) => {
    if (typeof v === 'number') seen.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  const kinds = [
    test1(),
    shoulder(),
    shut({ grams: 1 }),
    shoulder({ cost: 0 }),
    test1({ grams: 1 }),
  ];
  for (const t of kinds)
    walk([figures(t), byWeight(t), byValue(t), neededPrices(t, 950), neededMove(t, 950)]);
  assert.ok(seen.length > 40);
  for (const v of seen) assert.ok(Number.isSafeInteger(v), String(v));
});

test('a target margin: a price for each cut by weight, one move by value', () => {
  assert.deepEqual(
    value(neededPrices(shoulder(), 300)).map((p) => [p.line.name, p.price]),
    [
      ['Roast', 1_571],
      ['Dice', 1_571],
    ],
  );
  assert.equal(value(neededMove(shoulder(), 300)), 172);
  assert.equal(value(neededMove(shoulder(), 0)), -179);
  assert.throws(() => neededPrices(shoulder(), 1_000));
  assert.throws(() => neededMove(shoulder(), -1));
});

test('pounds: the price is per pound and the sum is exact', () => {
  const t = test1({
    unit: 'lb',
    grams: 4_536,
    cost: 5_000,
    lines: [line('cut', 'Loin', 3_629, 800)],
  });
  assert.equal(value(byWeight(t)).perUnit, 625);
  assert.equal(value(byValue(t)).parts[0].breakEven, 625);
  assert.equal(perUnit(5_000, 4_536, 'lb'), 500);
  assert.equal(figures(t).sales, 6_400);
});

test('two tubs of the same cut are one cut', () => {
  const t = test1({
    lines: [
      line('cut', 'Dice', 1_000, 900),
      line('cut', ' dice ', 500, 900),
      line('waste', 'Dice', 5),
    ],
  });
  assert.deepEqual(
    merged(t).lines.map((l) => [l.kind, l.name, l.grams]),
    [
      ['cut', 'Dice', 1_500],
      ['waste', 'Dice', 5],
    ],
  );
  assert.equal(value(byWeight(t)).cuts.length, 1);
});

test('the block bar', () => {
  const bar = barOf(shoulder());
  assert.deepEqual(
    bar.parts.map((p) => [p.kind, p.size]),
    [
      ['cut', 0.5],
      ['cut', 0.2],
      ['byproduct', 0.15],
      ['waste', 0.1],
    ],
  );
  assert.ok(Math.abs(bar.rest - 0.05) < 1e-9);
  assert.equal(bar.post, null);
  const over = barOf(shoulder({ grams: 7_600 }));
  assert.equal(over.rest, 0);
  assert.equal(over.post, 0.8);
  assert.ok(Math.abs(over.parts.reduce((s, p) => s + p.size, 0) - 1) < 1e-9);
  assert.deepEqual(barOf(test1()), { parts: [], rest: 1, post: null });
});
