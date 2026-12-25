import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { at, build, expenseInput, handoverInput, incidentInput } from './helpers.mjs';

const handover = (day, hhmm, actual, extra = {}) => build(handoverInput({
  scheduledAt: at(`2026-12-${day}T${hhmm}:00.000Z`), actualAt: actual ? at(`2026-12-${day}T${actual}:00.000Z`) : null, ...extra,
}));

test('week cells cover seven days ending today with the worst handover state', () => {
  const entries = [
    handover('05', '08:00', '08:00'),
    handover('04', '08:00', '08:20'),
    handover('04', '17:00', null, { result: 'missed' }),
    handover('03', '08:00', null, { result: 'cancelled', cancelledBy: 'me' }),
    handover('02', '08:00', '08:00'),
    d.withdrawEntry(handover('01', '08:00', null, { result: 'missed' }), 'Wrong day', new Date()),
  ];
  const cells = d.weekCells(entries, '2026-12-05');
  assert.deepEqual(cells.map((c) => c.key), ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
  assert.deepEqual(cells.map((c) => c.state), ['none', 'none', 'none', 'onTime', 'cancelled', 'missed', 'onTime']);
});

test('a week back shows the seven days immediately before the current week', () => {
  const current = d.weekCells([], '2026-12-05').map((c) => c.key);
  const earlier = d.weekCells([], '2026-12-05', 1).map((c) => c.key);
  assert.deepEqual(earlier, ['2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28']);
  assert.equal(d.addDays(earlier[6], 1), current[0]);
});

test('a handover from ten days ago shows in the week back with its state, not this week', () => {
  const tenDaysAgo = build(handoverInput({ scheduledAt: at('2026-11-25T08:00:00.000Z'), actualAt: null, result: 'missed' }));
  const entries = [tenDaysAgo];
  assert.equal(d.weekCells(entries, '2026-12-05', 0).every((c) => c.state === 'none'), true);
  const back = d.weekCells(entries, '2026-12-05', 1);
  assert.equal(back.find((c) => c.key === '2026-11-25')?.state, 'missed');
});

test('a late day outranks cancelled and on time', () => {
  const entries = [handover('05', '08:00', '08:00'), handover('05', '09:00', '09:30'), handover('05', '10:00', null, { result: 'cancelled', cancelledBy: 'other' })];
  assert.equal(d.dayState(entries, '2026-12-05'), 'late');
});

test('days use the entry own offset, not the device', () => {
  const e = build(incidentInput({ occurredAt: at('2026-12-05T23:30:00.000Z'), offsetMin: 120 }));
  assert.equal(d.entryDay(e), '2026-12-06');
  const west = build(handoverInput({ scheduledAt: at('2026-12-06T01:00:00.000Z'), actualAt: at('2026-12-06T01:00:00.000Z'), offsetMin: -300 }));
  assert.equal(d.entryDay(west), '2026-12-05');
});

test('the late filter finds late and missed handovers and leaves out withdrawn ones', () => {
  const late = handover('04', '08:00', '08:20');
  const missed = handover('03', '08:00', null, { result: 'missed' });
  const ok = handover('02', '08:00', '08:00');
  const gone = d.withdrawEntry(handover('01', '08:00', '08:40'), 'Duplicate', new Date());
  const incident = build(incidentInput());
  const all = [late, missed, ok, gone, incident];
  assert.deepEqual(d.filterEntries(all, 'late', null).map((e) => e.id), [late.id, missed.id]);
  assert.equal(d.filterEntries(all, 'all', null).length, 5);
  assert.deepEqual(d.filterEntries(all, 'incidents', null).map((e) => e.id), [incident.id]);
  assert.equal(d.filterEntries([build(expenseInput()), incident], 'expenses', null).length, 1);
  assert.deepEqual(d.filterEntries(all, 'all', '2026-12-04').map((e) => e.id), [late.id, incident.id]);
});

test('entries sort newest first and gain one heading per day', () => {
  const a = handover('03', '08:00', '08:00');
  const b = handover('04', '08:00', '08:00');
  const c = handover('04', '18:00', '18:00');
  const sorted = d.sortNewestFirst([a, b, c]);
  assert.deepEqual(sorted.map((e) => e.id), [c.id, b.id, a.id]);
  assert.deepEqual(d.sortOldestFirst([c, a, b]).map((e) => e.id), [a.id, b.id, c.id]);
  const items = d.withDayHeadings(sorted);
  assert.deepEqual(items.map((i) => (i.type === 'day' ? i.key : 'entry')), ['2026-12-04', 'entry', 'entry', '2026-12-03', 'entry']);
});

test('handover summary counts each outcome in the window', () => {
  const entries = [
    handover('05', '08:00', '08:00'),
    handover('04', '08:00', '08:20'),
    handover('03', '08:00', null, { result: 'missed' }),
    handover('02', '08:00', null, { result: 'cancelled', cancelledBy: 'me' }),
  ];
  assert.deepEqual(d.handoverSummary(entries, '2026-12-01', '2026-12-05'), { total: 4, onTime: 1, late: 1, missed: 1, cancelled: 1 });
});

test('handover summary includes both bounds and nothing outside them', () => {
  const before = build(handoverInput({ scheduledAt: at('2026-11-30T08:00:00.000Z'), actualAt: at('2026-11-30T08:00:00.000Z') }));
  const onFrom = handover('01', '08:00', '08:00');
  const onTo = handover('05', '08:00', '08:00');
  const after = handover('06', '08:00', '08:00');
  assert.equal(d.handoverSummary([before, onFrom, onTo, after], '2026-12-01', '2026-12-05').total, 2);
});

test('handover summary skips withdrawn and non-handover entries', () => {
  const gone = d.withdrawEntry(handover('04', '08:00', null, { result: 'missed' }), 'Duplicate', new Date());
  const kept = handover('03', '08:00', '08:00');
  const incident = build(incidentInput({ occurredAt: at('2026-12-04T17:00:00.000Z') }));
  const expense = build(expenseInput({ occurredAt: at('2026-12-04T10:00:00.000Z') }));
  assert.deepEqual(d.handoverSummary([gone, kept, incident, expense], '2026-12-01', '2026-12-05'), { total: 1, onTime: 1, late: 0, missed: 0, cancelled: 0 });
});

test('handover summary of nothing is all zeros', () => {
  assert.deepEqual(d.handoverSummary([], '2026-11-19', '2026-12-18'), { total: 0, onTime: 0, late: 0, missed: 0, cancelled: 0 });
});

test('summary words name only the non-zero counts', () => {
  assert.equal(d.summaryWords({ total: 12, onTime: 9, late: 2, missed: 1, cancelled: 0 }), 'Last 30 days: 12 handovers, 9 on time, 2 late, 1 missed');
  assert.equal(d.summaryWords({ total: 1, onTime: 0, late: 0, missed: 0, cancelled: 1 }), 'Last 30 days: 1 handover, 1 cancelled');
  assert.equal(d.summaryWords({ total: 0, onTime: 0, late: 0, missed: 0, cancelled: 0 }), 'Last 30 days: 0 handovers');
});

test('date helpers: keys, offsets and formatting', () => {
  assert.equal(d.addDays('2026-12-01', -1), '2026-11-30');
  assert.equal(d.addDays('2026-02-27', 2), '2026-03-01');
  assert.throws(() => d.assertDateKey('2026-02-30'), RangeError);
  assert.equal(d.isIsoInstant('2026-12-05T08:00:00.000Z'), true);
  assert.equal(d.isIsoInstant('2026-12-05T08:00:00Z'), false);
  assert.equal(d.isIsoInstant('1999-12-05T08:00:00.000Z'), false);
  assert.equal(d.minutesLate('2026-12-05T08:00:00.000Z', '2026-12-05T08:12:59.000Z'), 12);
  assert.equal(d.localDateKey('2026-12-05T23:30:00.000Z', 120), '2026-12-06');
  assert.ok(d.formatDateTime('2026-12-05T22:30:00.000Z', 120, 'en-US').includes('Dec 6, 2026'));
  assert.ok(/12:30/.test(d.formatTime('2026-12-05T22:30:00.000Z', 120, 'en-US')));
  assert.equal(d.offsetText(-330), '-05:30');
  assert.equal(d.offsetText(60), '+01:00');
  const noon = d.occurredFromDate('2026-12-01', new Date(2026, 11, 5, 9, 15));
  assert.equal(noon.getHours(), 12);
  const now = new Date(2026, 11, 5, 9, 15);
  assert.equal(d.occurredFromDate('2026-12-05', now), now);
});
