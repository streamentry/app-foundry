import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  allowanceFraction, allowanceLabel, allowanceSummary, lineAllowanceLabel, lineFormula, lineTotal, mulDivRoundHalfUp, overageFormula,
  roomFormula, roomSubtotal, setSelection, summarizeBid, totalsOf,
} from '../src/domain/index.ts';
import { line, sampleBid, selection } from './helpers.mjs';

test('line total rounds half up once per line', () => {
  assert.equal(lineTotal(line('a', 'x', 250, 12_000)), 30_000);
  assert.equal(lineTotal(line('a', 'x', 150, 333)), 500); // 4.995 -> 5.00
  assert.equal(lineTotal(line('a', 'x', 33, 50)), 17); // 0.165 -> 0.17
  assert.equal(lineTotal(line('a', 'x', 1, 49)), 0); // 0.0049 -> 0.00
  assert.equal(lineTotal(line('a', 'x', 1, 50)), 1); // 0.005 -> 0.01
  assert.equal(lineTotal(line('a', 'x', 300, 123_456)), 370_368);
});

test('mulDivRoundHalfUp is exact for large values', () => {
  assert.equal(mulDivRoundHalfUp(10_000_000_000, 9_999_999, 100), 999_999_900_000_000);
  assert.throws(() => mulDivRoundHalfUp(-1, 1, 1), RangeError);
  assert.throws(() => mulDivRoundHalfUp(1, 1, 0), RangeError);
});

test('line and room formulas show the arithmetic', () => {
  const bid = sampleBid();
  assert.match(lineFormula(bid.rooms[0].lines[2]), /^1\.5 × 3\.33 = 5\.00 \(rounded half up/);
  assert.equal(roomFormula(bid.rooms[0]), '300.00 + 4,000.00 + 5.00 = 4,305.00');
  assert.equal(roomFormula({ ...bid.rooms[0], lines: [] }), 'No lines yet = 0.00');
});

test('room subtotals sum the rounded lines', () => {
  const bid = sampleBid();
  assert.equal(roomSubtotal(bid.rooms[0]), 430_500);
  assert.equal(roomSubtotal(bid.rooms[1]), 370_385);
});

test('bid totals match the hand computation to the cent', () => {
  const t = totalsOf(sampleBid());
  assert.equal(t.subtotal.amountMinor, 800_885);
  assert.equal(t.markup.amountMinor, 80_089); // 800.885 half up
  assert.equal(t.contingency.amountMinor, 44_049); // 440.487
  assert.equal(t.tax.amountMinor, 76_314); // 763.143975
  assert.equal(t.total.amountMinor, 1_001_337);
  assert.deepEqual(t.figures.map((f) => f.label), ['Subtotal', 'Markup', 'Contingency', 'Tax', 'Total']);
});

test('every figure carries its formula', () => {
  const t = totalsOf(sampleBid());
  assert.equal(t.markup.formula, '8,008.85 (subtotal) × 10% = 800.89 (rounded half up)');
  assert.equal(t.contingency.formula, '8,809.74 (subtotal + markup) × 5% = 440.49 (rounded half up)');
  assert.equal(t.tax.formula, '9,250.23 (subtotal + markup + contingency) × 8.25% = 763.14 (rounded half up)');
  assert.equal(t.total.formula, '8,008.85 + 800.89 + 440.49 + 763.14 = 10,013.37');
  assert.equal(t.subtotal.formula, '2 rooms: 4,305.00 + 3,703.85 = 8,008.85');
});

test('with no rates the total is the subtotal and extra rows are omitted', () => {
  const t = totalsOf(sampleBid({}, { markupBps: 0, contingencyBps: 0, taxBps: 0 }));
  assert.equal(t.total.amountMinor, 800_885);
  assert.deepEqual(t.figures.map((f) => f.label), ['Subtotal', 'Total']);
  assert.equal(t.total.formula, '8,008.85 = 8,008.85');
});

test('markup only and tax only apply to the right bases', () => {
  assert.equal(totalsOf(sampleBid({}, { markupBps: 2000, contingencyBps: 0, taxBps: 0 })).total.amountMinor, 800_885 + 160_177); // 1601.77
  assert.equal(totalsOf(sampleBid({}, { markupBps: 0, contingencyBps: 0, taxBps: 1000 })).total.amountMinor, 800_885 + 80_089);
});

test('an empty bid totals zero', () => {
  const t = totalsOf({ rooms: [], markupBps: 1000, contingencyBps: 0, taxBps: 0 });
  assert.equal(t.total.amountMinor, 0);
  assert.equal(t.subtotal.formula, '0 rooms: 0.00 = 0.00');
});

test('allowance: no selection yet is open', () => {
  const s = allowanceSummary(sampleBid().rooms[0].lines);
  assert.equal(s.state, 'open');
  assert.equal(s.allowanceMinor, 400_000);
  assert.equal(s.selectedCount, 0);
  assert.equal(allowanceFraction(s), 0);
  assert.match(allowanceLabel(s, 'USD'), /none chosen yet/);
});

test('allowance: overage is max(0, actual - allowance) and is spelled out in words', () => {
  const bid = setSelection(sampleBid(), 'r1', 'l2', selection(424_000));
  const s = allowanceSummary(bid.rooms[0].lines);
  assert.equal(s.state, 'over');
  assert.equal(s.overageMinor, 24_000);
  assert.equal(s.creditMinor, 0);
  assert.equal(allowanceFraction(s), 1);
  assert.match(allowanceLabel(s, 'USD'), /^Over by .*240\.00$/);
  assert.match(lineAllowanceLabel(bid.rooms[0].lines[1], 'USD'), /Over by/);
  assert.equal(overageFormula(400_000, 424_000), 'max(0, 4,240.00 actual − 4,000.00 allowance) = 240.00');
});

test('allowance: underage is a credit and does not change the bid total', () => {
  const before = totalsOf(sampleBid()).total.amountMinor;
  const bid = setSelection(sampleBid(), 'r1', 'l2', selection(350_000));
  const s = allowanceSummary(bid.rooms[0].lines);
  assert.equal(s.state, 'within');
  assert.equal(s.creditMinor, 50_000);
  assert.equal(s.overageMinor, 0);
  assert.equal(allowanceFraction(s), 0.875);
  assert.match(allowanceLabel(s, 'USD'), /500\.00 credit/);
  assert.equal(totalsOf(bid).total.amountMinor, before);
});

test('allowance: an exact match is within with no credit; overage never changes the total either', () => {
  const exact = allowanceSummary(setSelection(sampleBid(), 'r1', 'l2', selection(400_000)).rooms[0].lines);
  assert.equal(exact.state, 'within');
  assert.equal(exact.creditMinor, 0);
  const over = setSelection(sampleBid(), 'r1', 'l2', selection(999_999));
  assert.equal(totalsOf(over).total.amountMinor, 1_001_337);
});

test('allowance: several lines add up and an over line is not hidden by an under line', () => {
  const lines = [
    line('a', 'A', 100, 10_000, { allowanceMinor: 10_000, selection: selection(12_000) }),
    line('b', 'B', 100, 10_000, { allowanceMinor: 10_000, selection: selection(7_000) }),
    line('c', 'C', 100, 5_000, { allowanceMinor: 5_000 }),
  ];
  const s = allowanceSummary(lines);
  assert.deepEqual([s.allowanceMinor, s.actualMinor, s.overageMinor, s.creditMinor, s.selectedCount, s.lineCount], [25_000, 19_000, 2_000, 3_000, 2, 3]);
  assert.equal(s.state, 'over');
});

test('lines that are not allowances are ignored', () => {
  const s = allowanceSummary([line('a', 'A', 100, 10_000)]);
  assert.equal(s.state, 'none');
  assert.equal(allowanceLabel(s, 'USD'), 'No allowances');
  assert.equal(lineAllowanceLabel(line('a', 'A', 100, 10_000), 'USD'), '');
});

test('summarizeBid counts priced rooms, lines and allowances', () => {
  const bid = sampleBid();
  const empty = { ...bid, rooms: [...bid.rooms, { id: 'r3', kind: 'other', name: 'Hall', lines: [] }] };
  const s = summarizeBid(empty);
  assert.equal(s.roomCount, 3);
  assert.equal(s.pricedRooms, 2);
  assert.equal(s.lineCount, 5);
  assert.equal(s.allowances.lineCount, 1);
});
