import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, id, rule, trip } from './fixtures.mjs';

test('plan preview finds the first date a rule would go over', () => {
  const r = rule({ limitDays: 10, window: { type: 'ROLLING', days: 30 } });
  const real = [trip('FR', '2026-05-01', '2026-05-06')];
  const planned = trip('FR', '2026-05-20', '2026-05-27', { planned: true });
  const [p] = d.previewPlan(planned, [r], real, '2026-05-10', 14);
  assert.equal(p.firstOverOn, '2026-05-24');
  assert.equal(p.peakUsed, 14);
  assert.equal(p.peakOn, '2026-05-27');
  assert.equal(p.adds, 8);
  assert.equal(p.affected, true);
  assert.equal(p.state, 'OVER');
  assert.equal(d.planBreaksRule([p]), true);
});

test('plan preview: a short trip stays within and rules for other places are not affected', () => {
  const r = rule({ limitDays: 10, window: { type: 'ROLLING', days: 30 } });
  const other = rule({ places: ['DE'], limitDays: 5 });
  const real = [trip('FR', '2026-05-01', '2026-05-06')];
  const planned = trip('FR', '2026-05-20', '2026-05-23', { planned: true });
  const [a, b] = d.previewPlan(planned, [r, other], real, '2026-05-10', 3);
  assert.equal(a.peakUsed, 10);
  assert.equal(a.firstOverOn, null);
  assert.equal(a.state, 'AT_LIMIT');
  assert.equal(b.affected, false);
  assert.equal(b.peakUsed, 0);
  assert.equal(d.planBreaksRule([a, b]), false);
});

test('plan preview slides a rolling window: old days drop out before the planned trip', () => {
  const r = rule({ limitDays: 10, window: { type: 'ROLLING', days: 30 } });
  const real = [trip('FR', '2026-05-01', '2026-05-09')];
  const planned = trip('FR', '2026-07-01', '2026-07-05', { planned: true });
  const [p] = d.previewPlan(planned, [r], real, '2026-05-10', 14);
  assert.equal(p.peakUsed, 5);
  assert.equal(p.firstOverOn, null);
});

test('plan preview counts the candidate against other planned trips and ignores its own saved copy', () => {
  const r = rule({ limitDays: 6, window: { type: 'ROLLING', days: 30 } });
  const first = trip('FR', '2026-06-01', '2026-06-04', { planned: true });
  const second = trip('FR', '2026-06-10', '2026-06-13', { planned: true });
  const [p] = d.previewPlan(second, [r], [first, second], '2026-05-10', 14);
  assert.equal(p.peakUsed, 8);
  assert.equal(p.firstOverOn, '2026-06-12');
});

test('plan preview crosses a calendar-year reset', () => {
  const r = rule({ limitDays: 5, window: { type: 'CALENDAR_YEAR' }, places: ['FR'] });
  const real = [trip('FR', '2026-12-20', '2026-12-31')];
  const planned = trip('FR', '2026-12-30', '2027-01-03', { planned: true });
  const [p] = d.previewPlan(planned, [r], real, TODAY, 14);
  assert.equal(p.peakUsed, 12);
  assert.equal(p.firstOverOn, '2026-12-30');
});

test('trip conflicts: same place overlap is found inclusive of both ends, other places are fine', () => {
  const existing = [trip('FR', '2026-03-01', '2026-03-10')];
  assert.equal(d.findTripConflict(trip('FR', '2026-03-10', '2026-03-12'), existing), existing[0]);
  assert.equal(d.findTripConflict(trip('FR', '2026-02-20', '2026-03-01'), existing), existing[0]);
  assert.equal(d.findTripConflict(trip('FR', '2026-03-11', '2026-03-12'), existing), null);
  assert.equal(d.findTripConflict(trip('ES', '2026-03-05', '2026-03-12'), existing), null);
  const open = [trip('FR', '2026-03-01', null)];
  assert.ok(d.findTripConflict(trip('FR', '2027-01-01', '2027-01-05'), open));
  const same = existing[0];
  assert.equal(d.findTripConflict({ ...same }, existing), null);
  assert.equal(d.describeTrip(same), 'FR, 2026-03-01 to 2026-03-10');
  assert.equal(d.describeTrip(open[0]), 'FR, from 2026-03-01 (still there)');
});

test('assertNoOverlaps finds a hidden overlap among many trips', () => {
  const many = Array.from({ length: 1500 }, (_, i) => trip('FR', d.addDays('2000-01-01', i * 3), d.addDays('2000-01-01', i * 3 + 1)));
  assert.doesNotThrow(() => d.assertNoOverlaps(many));
  assert.throws(() => d.assertNoOverlaps([...many, trip('FR', '2000-01-10', '2000-01-11')]), /overlap/);
});

test('year presence marks every day, the primary place is the latest arrival, and planned-only days are flagged', () => {
  const trips = [
    trip('FR', '2026-03-01', '2026-03-10'),
    trip('ES', '2026-03-10', '2026-03-12'),
    trip('PT', '2026-12-20', '2027-01-03', { planned: true }),
    trip('DE', '2025-12-30', '2026-01-02'),
  ];
  const map = d.yearPresence(2026, trips, TODAY);
  assert.deepEqual(map.get('2026-03-10')?.places, ['ES', 'FR']);
  assert.equal(map.get('2026-03-09')?.places[0], 'FR');
  assert.equal(map.get('2026-03-13'), undefined);
  assert.equal(map.get('2026-12-25')?.planned, true);
  assert.equal(map.get('2026-03-05')?.planned, false);
  assert.equal(map.get('2026-01-02')?.places[0], 'DE');
  assert.equal(map.has('2027-01-01'), false);
});

test('band layout puts Sunday in row 0, starts months in the right column and covers every day once', () => {
  const l = d.bandLayout(2026);
  assert.equal(l.slots[0].row, 4);
  assert.equal(l.slots[0].column, 0);
  assert.equal(l.slots[3].row, 0);
  assert.equal(l.slots[3].column, 1);
  assert.equal(l.monthColumns.length, 12);
  assert.equal(l.monthColumns[0], 0);
  assert.equal(new Set(l.slots.map((s) => `${s.column}:${s.row}`)).size, 365);
  assert.equal(l.columns, 53);
});

test('month counts give days and per-place counts for real trips only', () => {
  const trips = [trip('FR', '2026-03-28', '2026-04-02'), trip('ES', '2026-04-02', '2026-04-04'), trip('PT', '2026-04-10', '2026-04-12', { planned: true })];
  const m = d.monthCounts(2026, trips, TODAY);
  assert.equal(m[2].days, 4);
  assert.deepEqual(m[2].byPlace, [['FR', 4]]);
  assert.equal(m[3].days, 4);
  assert.deepEqual(m[3].byPlace, [['ES', 3], ['FR', 2]]);
  assert.equal(m[4].days, 0);
});

test('days in year clip a trip to the calendar year and open trips run to today', () => {
  assert.equal(d.daysInYear(trip('FR', '2025-12-30', '2026-01-02'), 2026, TODAY), 2);
  assert.equal(d.daysInYear(trip('FR', '2025-12-30', '2026-01-02'), 2025, TODAY), 2);
  assert.equal(d.daysInYear(trip('FR', '2026-12-01', null), 2026, TODAY), 5);
  assert.equal(d.tripLength(trip('FR', '2026-12-01', null), TODAY), 5);
  assert.equal(id('z').startsWith('z_'), true);
});

test('validation: trips, rules, accounts, entries, rates and settings', () => {
  const t = trip('FR', '2026-03-01', '2026-03-10');
  assert.deepEqual(d.makeTrip({ ...t, note: '  a   b ' }, TODAY).note, 'a b');
  assert.throws(() => d.makeTrip({ ...t, exit: '2026-02-01' }, TODAY), /before the entry/);
  assert.throws(() => d.makeTrip({ ...t, place: 'XX' }, TODAY), /place/);
  assert.throws(() => d.makeTrip({ ...t, planned: true, exit: null }, TODAY), /exit/);
  assert.throws(() => d.makeTrip({ ...t, exit: null, entry: '2027-01-01' }, TODAY), /started by today/);
  assert.doesNotThrow(() => d.makeTrip({ ...t, exit: null }, TODAY));
  assert.throws(() => d.makeTrip({ ...t, entry: '2000-01-01', exit: '2012-01-01' }, TODAY), /3,660/);
  assert.throws(() => d.makeTrip({ ...t, note: 'passport 123456789' }, TODAY), /number/);
  assert.throws(() => d.makeRule(rule({ places: [] })), /at least one/);
  assert.throws(() => d.makeRule(rule({ places: ['FR', 'FR'] })), /twice/);
  assert.throws(() => d.makeRule(rule({ limitDays: 0 })), /limit/);
  assert.throws(() => d.makeRule(rule({ limitDays: 1.5 })), /limit/);
  assert.throws(() => d.makeRule(rule({ name: ' ' })), /rule name/);
  assert.throws(() => d.makeRule(rule({ window: { type: 'FIXED', start: '2026-05-01', end: '2026-04-01' } })), /cannot end/);
  assert.throws(() => d.makeRule(rule({ window: { type: 'ROLLING', days: 0 } })), /window length/);
  assert.throws(() => d.makeRule(rule({ travelMode: 'ALL' })), /travel/);
  assert.throws(() => d.makeAccount({ id: 'a', label: 'Acct 12345678', currency: 'USD' }), /number/);
  assert.throws(() => d.makeAccount({ id: 'a', label: 'ok', currency: 'usd' }), /currency/);
  assert.throws(() => d.makeEntry({ id: 'e', accountId: 'a', date: '2026-01-01', balanceMinor: -1 }), /zero or more/);
  assert.throws(() => d.makeEntry({ id: 'e', accountId: 'a', date: '2026-01-01', balanceMinor: 1.5 }), /zero or more/);
  assert.throws(() => d.makeRate({ year: 2026, currency: 'EUR', rateMicros: 0 }), /more than zero/);
  assert.throws(() => d.makeSettings({ nearDays: 0, homeCurrency: 'USD', thresholdMinor: null, setupDone: true }), /Near limit/);
  assert.throws(() => d.makeSettings({ nearDays: 14, homeCurrency: 'USD', thresholdMinor: -1, setupDone: true }), /threshold/);
  assert.equal(d.parseWholeNumber(' 90 ', 'Limit'), 90);
  assert.throws(() => d.parseWholeNumber('9.5', 'Limit'));
  assert.throws(() => d.parseWholeNumber('-1', 'Limit'));
});
