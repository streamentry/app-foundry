import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assertValidLineUpdate, decideLine, estimateTotals, lineFormula, lineTotalMinor, makeLine, reopenLine, totalsFor,
} from '../src/domain/index.ts';
import { feeLine, laborLine, partLine, record } from './helpers.mjs';

test('labor total is minutes x hourly rate / 60 rounded half-up', () => {
  assert.equal(lineTotalMinor(laborLine()), 18_000); // 1:30 at 120.00
  assert.equal(lineTotalMinor(laborLine({ minutes: 50, rateMinor: 9_500 })), 7_917); // 7916.67
  assert.equal(lineTotalMinor(laborLine({ minutes: 1, rateMinor: 10_050 })), 168); // 167.5 rounds up
  assert.equal(lineTotalMinor(laborLine({ minutes: 7, rateMinor: 1_000 })), 117); // 116.67
  assert.equal(lineTotalMinor(laborLine({ minutes: 60, rateMinor: 0 })), 0);
});

test('part total applies the markup once, then rounds half-up', () => {
  assert.equal(lineTotalMinor(partLine()), 3_125); // 2.5 x 10.00 + 25%
  assert.equal(lineTotalMinor(partLine({ qtyHundredths: 300, unitMinor: 333, markupBps: 0 })), 999);
  assert.equal(lineTotalMinor(partLine({ qtyHundredths: 100, unitMinor: 5, markupBps: 1_000 })), 6); // 5.5 rounds up
  assert.equal(lineTotalMinor(partLine({ qtyHundredths: 1, unitMinor: 100, markupBps: 0 })), 1);
  assert.throws(() => partLine({ qtyHundredths: 99_999_999, unitMinor: 10_000_000_000, markupBps: 50_000 }), /too large/);
  assert.equal(lineTotalMinor(partLine({ qtyHundredths: 100, unitMinor: 10_000_000_000, markupBps: 0 })), 10_000_000_000);
});

test('fee and sublet totals are quantity x amount', () => {
  assert.equal(lineTotalMinor(feeLine()), 3_500);
  assert.equal(lineTotalMinor(feeLine({ kind: 'sublet', unitMinor: 25_000 })), 25_000);
  assert.equal(lineTotalMinor(feeLine({ qtyHundredths: 150, unitMinor: 333 })), 500); // 499.5 rounds up
});

test('the formula shows the substituted numbers', () => {
  assert.equal(lineFormula(laborLine(), 'USD', 'en-US'), '1:30 h × $120.00/h = $180.00');
  assert.equal(lineFormula(partLine(), 'USD', 'en-US'), '2.5 × $10.00 + 25% = $31.25');
  assert.equal(lineFormula(partLine({ markupBps: 0, qtyHundredths: 300, unitMinor: 333 }), 'USD', 'en-US'), '3 × $3.33 = $9.99');
  assert.equal(lineFormula(feeLine(), 'USD', 'en-US'), '$35.00 = $35.00');
  assert.equal(lineFormula(feeLine({ qtyHundredths: 150, unitMinor: 333 }), 'USD', 'en-US'), '1.5 × $3.33 = $5.00');
});

test('totals: tax is applied once to the subtotal', () => {
  const lines = [laborLine(), partLine(), feeLine()];
  assert.deepEqual(totalsFor(lines, 0), { subtotal: 24_625, tax: 0, total: 24_625, count: 3 });
  assert.deepEqual(totalsFor(lines, 825), { subtotal: 24_625, tax: 2_032, total: 26_657, count: 3 });
  assert.deepEqual(totalsFor([], 825), { subtotal: 0, tax: 0, total: 0, count: 0 });
});

test('approved, pending and declined totals each carry their own tax', () => {
  const lines = [
    decideLine(laborLine(), 'approved', record()),
    decideLine(partLine(), 'declined', record({ method: 'text' })),
    feeLine(),
  ];
  const t = estimateTotals(lines, 825);
  assert.deepEqual([t.approved.subtotal, t.approved.tax, t.approved.total], [18_000, 1_485, 19_485]);
  assert.deepEqual([t.declined.subtotal, t.declined.tax, t.declined.total], [3_125, 258, 3_383]);
  assert.deepEqual([t.pending.subtotal, t.pending.tax, t.pending.total], [3_500, 289, 3_789]);
  assert.deepEqual([t.quoted.subtotal, t.quoted.tax, t.quoted.total], [21_500, 1_774, 23_274]);
  assert.equal(t.quoted.count, 2);
});

test('decideLine moves PENDING to APPROVED or DECLINED with a record', () => {
  const a = decideLine(laborLine(), 'approved', record({ note: 'OK by phone', method: 'phone' }));
  assert.equal(a.decision, 'approved');
  assert.equal(a.record.method, 'phone');
  assert.equal(a.record.note, 'OK by phone');
  assert.equal(decideLine(laborLine(), 'declined', record()).decision, 'declined');
});

test('decideLine needs a name, a real date and a known method', () => {
  assert.throws(() => decideLine(laborLine(), 'approved', record({ name: '  ' })), /Name is required/);
  assert.throws(() => decideLine(laborLine(), 'approved', record({ date: '2026-02-30' })), RangeError);
  assert.throws(() => decideLine(laborLine(), 'approved', record({ date: 'yesterday' })), RangeError);
  assert.throws(() => decideLine(laborLine(), 'approved', record({ method: 'carrier pigeon' })), /Method/);
});

test('a decided line cannot be decided again or switched directly', () => {
  const a = decideLine(laborLine(), 'approved', record());
  assert.throws(() => decideLine(a, 'declined', record()), /already approved/);
  assert.throws(() => decideLine(a, 'approved', record()), RangeError);
  assert.throws(() => assertValidLineUpdate(a, { ...a, decision: 'declined' }), /not allowed/);
});

test('reopenLine returns a decided line to PENDING and clears its record', () => {
  const r = reopenLine(decideLine(partLine(), 'declined', record()));
  assert.equal(r.decision, 'pending');
  assert.equal(r.record, null);
  assert.throws(() => reopenLine(laborLine()), /already awaiting/);
});

test('assertValidLineUpdate locks decided lines and protects records', () => {
  const pending = laborLine();
  const approved = decideLine(pending, 'approved', record());
  assertValidLineUpdate(pending, { ...pending, description: 'Rear pads' });
  assertValidLineUpdate(pending, approved);
  assertValidLineUpdate(approved, reopenLine(approved));
  assert.throws(() => assertValidLineUpdate(approved, { ...approved, minutes: 120 }), /locked/);
  assert.throws(() => assertValidLineUpdate(approved, { ...approved, description: 'x' }), /locked/);
  assert.throws(() => assertValidLineUpdate(approved, { ...approved, record: { ...approved.record, name: 'Someone else' } }), /cannot be edited/);
  assert.throws(() => assertValidLineUpdate(pending, { ...pending, decision: 'approved' }), /not allowed/);
  assert.throws(() => assertValidLineUpdate(pending, { ...pending, inspectionId: 'other' }), /another inspection/);
  assert.throws(() => assertValidLineUpdate(approved, { ...approved, decision: 'pending', record: approved.record }), /not allowed/);
});

test('makeLine enforces per-kind fields and the decision/record pairing', () => {
  assert.throws(() => laborLine({ minutes: 0 }), /Labor time/);
  assert.throws(() => laborLine({ unitMinor: 5 }), /cannot have unitMinor/);
  assert.throws(() => partLine({ minutes: 10 }), /cannot have minutes/);
  assert.throws(() => partLine({ qtyHundredths: 0 }), /Quantity/);
  assert.throws(() => feeLine({ markupBps: 100 }), /cannot have markupBps/);
  assert.throws(() => partLine({ markupBps: 50_001 }), /Markup/);
  assert.throws(() => laborLine({ description: '   ' }), /Description is required/);
  assert.throws(() => laborLine({ kind: 'diagnostic' }), /Line kind/);
  assert.throws(() => laborLine({ decision: 'approved' }), /needs its decision record/);
  assert.throws(() => laborLine({ record: record() }), /cannot have a decision record/);
  assert.throws(() => laborLine({ rateMinor: -1 }), /Labor rate/);
  assert.throws(() => laborLine({ minutes: 1.5 }), /Labor time/);
  assert.equal(makeLine({ ...laborLine(), description: '  Pads  ' }).description, 'Pads');
});

test('the headline total always equals pending plus approved, even when tax rounds up on each part', () => {
  const one = { unitMinor: 1, qtyHundredths: 100 };
  const lines = [feeLine({ ...one, id: 'a' }), decideLine(feeLine({ ...one, id: 'b' }), 'approved', record())];
  const t = estimateTotals(lines, 5000); // 0.5 cent of tax on each cent rounds half-up to 1 cent
  assert.deepEqual([t.pending.tax, t.approved.tax], [1, 1]);
  assert.equal(t.quoted.tax, 2);
  assert.equal(t.quoted.total, t.pending.total + t.approved.total);
});
