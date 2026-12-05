import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { draftQuote, lineA, lineB } from './fixtures.mjs';

test('strict money parsing', () => {
  assert.equal(d.parseMoney('125'), 12500);
  assert.equal(d.parseMoney('1,250.50'), 125050);
  assert.equal(d.parseMoney('0.05'), 5);
  assert.equal(d.parseMoney('  '), null);
  assert.throws(() => d.parseMoney('-5'), RangeError);
  assert.throws(() => d.parseMoney('1.234'), RangeError);
  assert.throws(() => d.parseMoney('abc'), RangeError);
});

test('comma-decimal input follows the device separator', () => {
  assert.equal(d.parseMoney('125,50', ','), 12550);
  assert.equal(d.parseMoney('1.250,5', ','), 125050);
  assert.equal(d.parseQuantity('2,5', ','), 250);
  assert.equal(d.parseRatePercent('8,25', ','), 825);
  assert.equal(d.formatQuantity(250, ','), '2,5');
});

test('line amounts round half up once per line', () => {
  assert.equal(d.lineAmount(lineA), 30000);
  assert.equal(d.lineAmount(lineB), 500); // 1.5 x 3.33 = 4.995 -> 5.00
  assert.equal(d.lineAmount({ qtyHundredths: 1, unitPriceMinor: 50 }), 1); // 0.005 -> 0.01
  assert.equal(d.lineAmount({ qtyHundredths: 1, unitPriceMinor: 49 }), 0);
  assert.equal(d.lineAmount({ qtyHundredths: 100, unitPriceMinor: 0 }), 0);
});

test('totals: subtotal, discount, tax, total', () => {
  const none = d.totalsOf([lineA, lineB], 0, 0);
  assert.deepEqual(none, { subtotalMinor: 30500, discountMinor: 0, taxableMinor: 30500, taxMinor: 0, totalMinor: 30500 });
  const taxed = d.totalsOf([lineA, lineB], 0, 825);
  assert.equal(taxed.taxMinor, 2516); // 305.00 x 8.25% = 25.1625
  assert.equal(taxed.totalMinor, 33016);
  const both = d.totalsOf([lineA, lineB], 500, 825);
  assert.equal(both.taxableMinor, 30000);
  assert.equal(both.taxMinor, 2475);
  assert.equal(both.totalMinor, 32475);
  assert.equal(d.totalsOf([{ qtyHundredths: 100, unitPriceMinor: 1010 }], 0, 500).taxMinor, 51); // 50.5 rounds up
  assert.equal(d.totalsOf([], 0, 0).totalMinor, 0);
});

test('a discount above the subtotal is refused', () => {
  assert.throws(() => d.totalsOf([lineA], 30001, 0), /discount/i);
  assert.throws(() => d.totalsOf([lineA], -1, 0), RangeError);
});

test('formulas show the arithmetic', () => {
  assert.equal(d.lineFormula(lineA), '2.5 hr x 120.00 = 300.00');
  assert.equal(d.lineFormula(lineB), '1.5 m x 3.33 = 5.00');
  assert.equal(d.taxFormula(d.totalsOf([lineA, lineB], 0, 825), 825), '8.25% of 305.00 = 25.16');
  assert.equal(d.taxFormula(d.totalsOf([lineA], 0, 0), 0), '');
});

test('line and quote validation', () => {
  assert.throws(() => d.makeLine({ ...lineA, qtyHundredths: 0 }), RangeError);
  assert.throws(() => d.makeLine({ ...lineA, unitPriceMinor: -1 }), RangeError);
  assert.throws(() => d.makeLine({ ...lineA, unitPriceMinor: 1.5 }), RangeError);
  assert.throws(() => d.makeLine({ ...lineA, description: '  ' }), /required/);
  assert.throws(() => d.makeLine({ ...lineA, kind: 'gold' }), RangeError);
  assert.throws(() => d.makeLine({ ...lineA, description: 'a\u0000b' }), RangeError);
  assert.equal(d.makeLine({ ...lineA, unitPriceMinor: 0 }).unitPriceMinor, 0);
});

test('draft editing is immutable and limited to drafts', () => {
  const q = draftQuote();
  const more = d.addLine(q, { ...lineA, id: 'l3' });
  assert.equal(q.lines.length, 2);
  assert.equal(more.lines.length, 3);
  const changed = d.replaceLine(q, { ...lineA, qtyHundredths: 400 });
  assert.equal(d.quoteTotals(changed).subtotalMinor, 48500);
  assert.equal(q.lines[0].qtyHundredths, 250);
  const fewer = d.removeLine({ ...q, discountMinor: 30000 }, 'l1');
  assert.equal(fewer.discountMinor, 500); // lowered to the new subtotal
  assert.throws(() => d.removeLine(q, 'nope'), RangeError);
  assert.throws(() => d.updateDraft(q, { discountMinor: 99999999 }), RangeError);
  assert.equal(d.updateDraft(q, { taxBps: 825 }).taxBps, 825);
  const sent = d.markSent(q, '2026-12-02');
  assert.throws(() => d.addLine(sent, { ...lineA, id: 'x' }), /draft/);
  assert.throws(() => d.updateDraft(sent, { title: 'x' }), /draft/);
  assert.equal(d.isEditable(sent), false);
});

test('a quote has at most 60 lines', () => {
  let q = draftQuote({ lines: [] });
  for (let i = 0; i < 60; i += 1) q = d.addLine(q, { ...lineB, id: `x${i}` });
  assert.throws(() => d.addLine(q, { ...lineB, id: 'x60' }), /60/);
});

test('copying makes a new draft with new ids and leaves the original alone', () => {
  const q = draftQuote({ taxBps: 825, discountMinor: 500, notes: 'n' });
  const copy = d.copyAsNewDraft(q, { id: 'q2', number: 2, createdOn: '2026-12-05' });
  assert.equal(copy.status, 'draft');
  assert.equal(copy.number, 2);
  assert.equal(copy.lines.length, 2);
  assert.notEqual(copy.lines[0].id, q.lines[0].id);
  assert.equal(d.quoteTotals(copy).totalMinor, d.quoteTotals(q).totalMinor);
  assert.equal(q.number, 1);
});
