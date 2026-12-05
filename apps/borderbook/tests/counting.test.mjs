import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, rule, trip } from './fixtures.mjs';

const count = (t, mode, today = TODAY) => d.tripDays(t, mode, today).length;

test('travel-day modes on a closed trip, 1 to 10 March (10 inclusive days)', () => {
  const t = trip('FR', '2026-03-01', '2026-03-10');
  assert.equal(count(t, 'BOTH'), 10);
  assert.equal(count(t, 'ARRIVAL'), 9);
  assert.equal(count(t, 'DEPARTURE'), 9);
  assert.equal(count(t, 'NEITHER'), 8);
});

test('a same-day trip counts unless the mode is NEITHER', () => {
  const t = trip('FR', '2026-03-05', '2026-03-05');
  assert.equal(count(t, 'BOTH'), 1);
  assert.equal(count(t, 'ARRIVAL'), 1);
  assert.equal(count(t, 'DEPARTURE'), 1);
  assert.equal(count(t, 'NEITHER'), 0);
});

test('an open trip runs through today and has no departure day', () => {
  const t = trip('FR', '2026-03-01', null);
  assert.equal(count(t, 'BOTH', '2026-03-10'), 10);
  assert.equal(count(t, 'ARRIVAL', '2026-03-10'), 10);
  assert.equal(count(t, 'DEPARTURE', '2026-03-10'), 9);
  assert.equal(count(t, 'NEITHER', '2026-03-10'), 9);
  assert.equal(count(t, 'BOTH', '2026-02-20'), 0);
});

test('leap day is counted and a non-leap February is not', () => {
  assert.equal(count(trip('FR', '2024-02-28', '2024-03-01'), 'BOTH'), 3);
  assert.equal(count(trip('FR', '2026-02-28', '2026-03-01'), 'BOTH'), 2);
  assert.equal(d.isLeapYear(2024), true);
  assert.equal(d.isLeapYear(2100), false);
  assert.equal(d.isLeapYear(2000), true);
  assert.equal(d.bandLayout(2024).slots.length, 366);
  assert.equal(d.bandLayout(2026).slots.length, 365);
});

test('rolling window is the N days ending today, inclusive', () => {
  const r = rule({ window: { type: 'ROLLING', days: 183 } });
  assert.deepEqual(d.windowAt(r, TODAY), { start: '2026-06-06', end: '2026-12-05' });
  assert.equal(d.inclusiveDays('2026-06-06', '2026-12-05'), 183);
});

test('rolling count ignores days before the window and sums the rest', () => {
  const r = rule({ limitDays: 183, window: { type: 'ROLLING', days: 183 } });
  const trips = [
    trip('FR', '2026-01-01', '2026-06-05'),
    trip('FR', '2026-06-08', '2026-06-10'),
    trip('FR', '2026-11-01', '2026-11-30'),
  ];
  const s = d.summarizeRule(r, trips, TODAY, 14);
  assert.equal(s.used, 3 + 30);
  assert.equal(s.left, 183 - 33);
  assert.equal(d.leftText(s.left), '150 left');
});

test('a trip straddling the window start counts only its days inside', () => {
  const r = rule({ window: { type: 'ROLLING', days: 183 } });
  const s = d.summarizeRule(r, [trip('FR', '2026-06-01', '2026-06-10')], TODAY, 14);
  assert.equal(s.used, 5);
});

test('distinct dates: two places on one travel day are counted once, by mode', () => {
  const trips = [trip('FR', '2026-03-01', '2026-03-10'), trip('ES', '2026-03-10', '2026-03-15')];
  const used = (travelMode) => d.summarizeRule(rule({ places: ['FR', 'ES'], travelMode, window: { type: 'ROLLING', days: 365 } }), trips, TODAY, 14).used;
  assert.equal(used('BOTH'), 15);
  assert.equal(used('NEITHER'), 12);
  assert.equal(used('ARRIVAL'), 14);
  assert.equal(used('DEPARTURE'), 14);
});

test('a rule counts only its own places and never planned trips', () => {
  const trips = [trip('FR', '2026-03-01', '2026-03-10'), trip('DE', '2026-04-01', '2026-04-20'), trip('FR', '2026-05-01', '2026-05-05', { planned: true })];
  assert.equal(d.summarizeRule(rule({ places: ['FR'], window: { type: 'ROLLING', days: 365 } }), trips, TODAY, 14).used, 10);
  assert.equal(d.summarizeRule(rule({ places: ['FR', 'DE'], window: { type: 'ROLLING', days: 365 } }), trips, TODAY, 14).used, 30);
});

test('calendar-year window reads the year of the date', () => {
  const r = rule({ window: { type: 'CALENDAR_YEAR' }, limitDays: 100 });
  assert.deepEqual(d.windowAt(r, TODAY), { start: '2026-01-01', end: '2026-12-31' });
  const trips = [trip('FR', '2025-12-20', '2026-01-02'), trip('FR', '2026-07-01', '2026-07-03')];
  assert.equal(d.summarizeRule(r, trips, TODAY, 14).used, 2 + 3);
});

test('fixed window counts only dates inside it and never future dates', () => {
  const r = rule({ window: { type: 'FIXED', start: '2026-04-01', end: '2026-12-31' } });
  assert.equal(d.summarizeRule(r, [trip('FR', '2026-03-25', '2026-04-03')], TODAY, 14).used, 3);
  const open = trip('FR', '2026-12-01', null);
  assert.equal(d.summarizeRule(r, [open], TODAY, 14).used, 5);
});

test('states: WITHIN above the near setting, NEAR 1..n, AT_LIMIT 0, OVER below', () => {
  assert.equal(d.ruleState(15, 14), 'WITHIN');
  assert.equal(d.ruleState(14, 14), 'NEAR');
  assert.equal(d.ruleState(1, 14), 'NEAR');
  assert.equal(d.ruleState(0, 14), 'AT_LIMIT');
  assert.equal(d.ruleState(-1, 14), 'OVER');
  assert.equal(d.ruleState(8, 7), 'WITHIN');
  assert.equal(d.ruleState(7, 7), 'NEAR');
  assert.equal(d.leftText(-3), 'over by 3');
  assert.equal(d.leftText(0), '0 left');
});

test('summary reaches AT_LIMIT and OVER at the right day', () => {
  const r = rule({ limitDays: 10, window: { type: 'ROLLING', days: 30 } });
  assert.equal(d.summarizeRule(r, [trip('FR', '2026-11-26', '2026-12-05')], TODAY, 14).state, 'AT_LIMIT');
  const over = d.summarizeRule(r, [trip('FR', '2026-11-25', '2026-12-05')], TODAY, 14);
  assert.equal(over.state, 'OVER');
  assert.equal(over.left, -1);
});

test('epoch day helpers round-trip and compute weekdays', () => {
  assert.equal(d.toEpochDay('1970-01-01'), 0);
  assert.equal(d.fromEpochDay(d.toEpochDay('2024-02-29')), '2024-02-29');
  assert.equal(d.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(d.addDays('2024-03-01', -1), '2024-02-29');
  assert.equal(d.weekdayOf('2026-12-05'), 6);
  assert.equal(d.weekdayOf('2026-01-01'), 4);
  assert.throws(() => d.assertDateKey('2026-02-30'));
  assert.throws(() => d.assertDateKey('2026-2-3'));
});
