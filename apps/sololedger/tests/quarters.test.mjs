import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('calendar quarters start in January, April, July and October', () => {
  assert.equal(d.quarterStartFor('2026-12-05', 1), '2026-10-01');
  assert.equal(d.quarterStartFor('2026-02-28', 1), '2026-01-01');
  assert.equal(d.quarterStartFor('2026-04-01', 1), '2026-04-01');
  assert.equal(d.quarterStartFor('2026-06-30', 1), '2026-04-01');
  assert.equal(d.quarterStartFor('2026-07-01', 1), '2026-07-01');
});

test('a fiscal start month moves every quarter, across the year boundary', () => {
  assert.equal(d.quarterStartFor('2026-03-15', 4), '2026-01-01');
  assert.equal(d.quarterStartFor('2026-04-01', 4), '2026-04-01');
  assert.equal(d.quarterStartFor('2026-01-15', 11), '2025-11-01');
  assert.equal(d.quarterStartFor('2026-11-30', 11), '2026-11-01');
  assert.equal(d.quarterStartFor('2026-02-01', 2), '2026-02-01');
});

test('quarter end is the last day of the third month, leap years included', () => {
  assert.equal(d.quarterEnd('2026-10-01'), '2026-12-31');
  assert.equal(d.quarterEnd('2026-01-01'), '2026-03-31');
  assert.equal(d.quarterEnd('2025-11-01'), '2026-01-31');
  assert.equal(d.quarterEnd('2026-11-01'), '2027-01-31');
  assert.equal(d.quarterEnd('2023-12-01'), '2024-02-29');
  assert.equal(d.quarterEnd('2025-12-01'), '2026-02-28');
});

test('shifting a quarter moves three months', () => {
  assert.equal(d.shiftQuarter('2026-10-01', 1), '2027-01-01');
  assert.equal(d.shiftQuarter('2026-10-01', -1), '2026-07-01');
  assert.equal(d.shiftQuarter('2026-01-01', -1), '2025-10-01');
  assert.equal(d.shiftQuarter('2026-10-01', 0), '2026-10-01');
});

test('quarter starts are checked against the fiscal start month', () => {
  assert.equal(d.isQuarterStart('2026-10-01', 1), true);
  assert.equal(d.isQuarterStart('2026-11-01', 1), false);
  assert.equal(d.isQuarterStart('2026-11-01', 11), true);
  assert.equal(d.isQuarterStart('2026-10-02', 1), false);
  assert.equal(d.isQuarterStart('nonsense', 1), false);
});

test('labels name the quarter and the fiscal year', () => {
  assert.equal(d.quarterLabel('2026-10-01', 1), 'Q4 2026');
  assert.equal(d.quarterLabel('2026-01-01', 1), 'Q1 2026');
  assert.equal(d.quarterLabel('2026-04-01', 4), 'FY2026 Q1');
  assert.equal(d.quarterLabel('2026-01-01', 4), 'FY2025 Q4');
  assert.equal(d.quarterLabel('2025-11-01', 11), 'FY2025 Q1');
});

test('fiscal start months outside 1 to 12 are rejected', () => {
  for (const bad of [0, 13, 1.5, -1, Number.NaN]) assert.throws(() => d.assertFiscalStart(bad), RangeError);
});

const ctx = (events = []) => ({ events, fiscalStartMonth: 1, today: '2026-10-01' });

test('a quarter can be closed only after it has ended, and only once', () => {
  const closed = d.closeQuarter('2026-07-01', ctx(), 'q1');
  assert.deepEqual(closed, { id: 'q1', quarterStart: '2026-07-01', kind: 'closed', on: '2026-10-01', reason: '' });
  assert.throws(() => d.closeQuarter('2026-07-01', { ...ctx(), today: '2026-09-30' }), /after its last day/);
  assert.throws(() => d.closeQuarter('2026-10-01', ctx()), /after its last day/);
  assert.throws(() => d.closeQuarter('2026-07-01', ctx([closed])), /already closed/);
  assert.throws(() => d.closeQuarter('2026-08-01', ctx()), /not the start/);
});

test('reopening needs a closed quarter and a reason, and both events are kept', () => {
  const closed = d.closeQuarter('2026-07-01', ctx(), 'q1');
  assert.throws(() => d.reopenQuarter('2026-07-01', 'oops', ctx()), /not closed/);
  assert.throws(() => d.reopenQuarter('2026-07-01', '  ', ctx([closed])), /Reason is required/);
  const reopened = d.reopenQuarter('2026-07-01', 'Missed a receipt', { ...ctx([closed]), today: '2026-10-20' }, 'q2');
  assert.equal(reopened.kind, 'reopened');
  assert.equal(reopened.reason, 'Missed a receipt');
  const events = [closed, reopened];
  assert.equal(d.quarterStatus(events, '2026-07-01'), 'open');
  assert.equal(d.quarterStatus([closed], '2026-07-01'), 'closed');
  assert.equal(d.quarterStatus([], '2026-07-01'), 'open');
  assert.equal(d.closedQuarterStarts([closed]).has('2026-07-01'), true);
  assert.equal(d.closedQuarterStarts(events).has('2026-07-01'), false);
  // it can be closed again after a reopen
  const again = d.closeQuarter('2026-07-01', { ...ctx(events), today: '2026-10-25' }, 'q3');
  assert.equal(d.quarterStatus([...events, again], '2026-07-01'), 'closed');
});

test('dates in a closed quarter are locked', () => {
  const closed = d.closeQuarter('2026-07-01', ctx(), 'q1');
  assert.equal(d.isDateLocked('2026-08-15', 1, [closed]), true);
  assert.equal(d.isDateLocked('2026-10-15', 1, [closed]), false);
  assert.throws(() => d.assertDateOpen('2026-09-30', 1, [closed]), /closed quarter/);
  assert.doesNotThrow(() => d.assertDateOpen('2026-10-01', 1, [closed]));
});
