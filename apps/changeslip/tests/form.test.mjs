import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createChangeOrder, parseChangeOrderFields, previewLineTotal, previewTotals } from '../src/domain/index.ts';
import { project, TODAY } from './helpers.mjs';

const fields = (extra = {}) => ({
  title: 'Add outlet', description: '', reason: 'clientRequest', isCredit: false, timeDays: '2', taxPercent: '8.25',
  lines: [
    { key: 'a', description: 'Labour', qty: '2.5', unit: 'hr', price: '120.00' },
    { key: 'b', description: 'Cable', qty: '1.5', unit: 'm', price: '3.33' },
  ],
  ...extra,
});

test('form text becomes integer change order input', () => {
  const input = parseChangeOrderFields(fields());
  assert.equal(input.timeImpactDays, 2);
  assert.equal(input.taxBps, 825);
  assert.deepEqual(input.lines.map((l) => [l.qtyHundredths, l.unitPriceMinor]), [[250, 12_000], [150, 333]]);
  assert.equal(createChangeOrder(project(), { id: 'x', ...input }, TODAY).co.lines.length, 2);
});

test('blank lines are skipped, partial lines are rejected with the line number', () => {
  const blank = { key: 'c', description: '', qty: '', unit: '', price: '' };
  assert.equal(parseChangeOrderFields(fields({ lines: [...fields().lines, blank] })).lines.length, 2);
  const partial = { key: 'c', description: 'Tile', qty: '', unit: '', price: '10' };
  assert.throws(() => parseChangeOrderFields(fields({ lines: [...fields().lines, partial] })), /Line 3: Enter a quantity/);
  const noPrice = { key: 'c', description: 'Tile', qty: '1', unit: '', price: '' };
  assert.throws(() => parseChangeOrderFields(fields({ lines: [noPrice] })), /Line 1: Enter a unit price/);
  assert.throws(() => parseChangeOrderFields(fields({ lines: [{ ...noPrice, price: '-5' }] })), /Line 1: Enter an amount/);
});

test('days and tax rate are strict', () => {
  assert.equal(parseChangeOrderFields(fields({ timeDays: '' })).timeImpactDays, 0);
  assert.throws(() => parseChangeOrderFields(fields({ timeDays: '1.5' })), /whole number of days/);
  assert.throws(() => parseChangeOrderFields(fields({ timeDays: '-2' })), RangeError);
  assert.equal(parseChangeOrderFields(fields({ taxPercent: '' })).taxBps, 0);
  assert.throws(() => parseChangeOrderFields(fields({ taxPercent: '101' })), RangeError);
});

test('live preview matches the stored totals and is null until valid', () => {
  assert.equal(previewLineTotal(fields().lines[1]), 500);
  assert.equal(previewLineTotal({ key: 'z', description: '', qty: '', unit: '', price: '' }), null);
  const t = previewTotals(fields());
  assert.deepEqual([t.subtotal, t.tax, t.total, t.signed], [30_500, 2_516, 33_016, 33_016]);
  assert.equal(previewTotals(fields({ isCredit: true })).signed, -33_016);
  assert.equal(previewTotals(fields({ lines: [] })), null);
  assert.equal(previewTotals(fields({ taxPercent: 'x' })), null);
});
