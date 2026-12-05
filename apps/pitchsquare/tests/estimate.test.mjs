import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estimateTotals, lineFormula, lineFromItem, lineResult, measuredQty, sourceLabel } from '../src/domain/estimate.ts';
import { makeJob } from '../src/domain/model.ts';
import { roofTotals } from '../src/domain/roof.ts';
import { job, items, lines, planes } from './fixtures.mjs';

const roof = roofTotals(job, planes);

test('measured quantities come from the totals in hundredths of the unit', () => {
  assert.equal(measuredQty('squares', roof), 1342);
  assert.equal(measuredQty('squaresWaste', roof), 1476);
  assert.equal(measuredQty('bundles', roof), 4500);
  assert.equal(measuredQty('starter', roof), 8000); // 9,600 tenths = 80 ft
  assert.equal(measuredQty('eavesRakes', roof), 8000);
  assert.equal(measuredQty('ridgeCap', roof), 3000);
  assert.equal(measuredQty('eaves', roof), 5000);
  assert.equal(measuredQty('rakes', roof), 3000);
  assert.equal(measuredQty('ridges', roof), 2000);
  assert.equal(measuredQty('hips', roof), 1000);
  assert.equal(measuredQty('valleys', roof), 500);
  assert.equal(measuredQty('none', roof), null);
});

test('line amounts: measured, default and typed quantities in integer cents', () => {
  const [shingles, starter, bundles, labour, vents, flashing] = lines.map((l) => lineResult(l, roof));
  assert.equal(shingles.amountCents, 177_120); // 14.76 x 120.00
  assert.equal(shingles.source, 'measured');
  assert.equal(starter.amountCents, 12_000); // 80 ft x 1.50
  assert.equal(bundles.amountCents, 157_455); // 45 x 34.99
  assert.equal(labour.amountCents, 250_000); // lump sum defaults to 1
  assert.equal(labour.source, 'default');
  assert.equal(vents.amountCents, 6_997); // 3.5 x 19.99 = 69.965 rounds half up
  assert.equal(vents.source, 'typed');
  assert.equal(flashing.amountCents, 0);
  assert.equal(flashing.unpriced, true);
});

test('a typed quantity overrides the measurement', () => {
  const overridden = lineResult({ ...lines[0], qtyCenti: 1500 }, roof);
  assert.equal(overridden.qtyCenti, 1500);
  assert.equal(overridden.amountCents, 180_000);
  assert.equal(sourceLabel(overridden), 'Quantity typed');
  assert.equal(sourceLabel(lineResult(lines[0], roof)), 'From measurements');
});

test('subtotal, tax and total use half-up cents', () => {
  const e = estimateTotals(job, lines, roof);
  assert.equal(e.subtotalCents, 603_572);
  assert.equal(e.taxCents, 49_795); // 8.25 % of 6,035.72 = 497.9469
  assert.equal(e.totalCents, 653_367);
  assert.equal(e.unpricedCount, 1);
  assert.equal(e.lines.length, 6);
});

test('tax rounds half up and zero tax adds nothing', () => {
  const half = makeJob({ ...job, taxBp: 825 });
  const one = [{ ...lines[3], unitPriceCents: 1000 }];
  assert.equal(estimateTotals(half, one, roof).taxCents, 83); // 82.5 cents
  const none = estimateTotals(makeJob({ ...job, taxBp: 0 }), one, roof);
  assert.equal(none.taxCents, 0);
  assert.equal(none.totalCents, 1000);
});

test('an estimate with no lines totals zero', () => {
  const e = estimateTotals(job, [], roof);
  assert.deepEqual([e.subtotalCents, e.taxCents, e.totalCents, e.unpricedCount], [0, 0, 0, 0]);
});

test('lines copy the list item and leave the list untouched', () => {
  const line = lineFromItem(items[0], 'lx', 'j1', 7);
  assert.deepEqual([line.name, line.unit, line.measure, line.unitPriceCents, line.qtyCenti, line.position], ['Shingles', 'square', 'squaresWaste', 12000, null, 7]);
  const unpriced = lineFromItem(items[1], 'ly', 'j1', 8);
  assert.equal(unpriced.unitPriceCents, null);
  assert.equal(lineResult(unpriced, roof).unpriced, true);
});

test('line formula shows the substituted values', () => {
  assert.equal(lineFormula(lineResult(lines[0], roof), '$', 'en-US'), '14.76 × $120.00 = $1,771.20');
  assert.match(lineFormula(lineResult(lines[5], roof), '$', 'en-US'), /No price yet/);
});
