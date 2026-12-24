import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, dayOf, daysBetween, isDay, seasonOf, weekStart } from '../src/domain/dates.ts';

test('days are local calendar days', () => {
  assert.equal(dayOf(new Date(2026, 11, 24, 23, 59).getTime()), '2026-12-24');
  assert.equal(dayOf(new Date(2026, 0, 1, 0, 0).getTime()), '2026-01-01');
});

test('day arithmetic crosses months, years and clock changes', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-12-20', '2026-12-24'), 4);
  assert.equal(daysBetween('2026-12-24', '2026-12-20'), -4);
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-10-24', '2026-10-26'), 2);
});

test('only real days are days', () => {
  assert.equal(isDay('2026-12-24'), true);
  assert.equal(isDay('2026-02-30'), false);
  assert.equal(isDay('2026-1-1'), false);
  assert.equal(isDay(20261224), false);
  assert.equal(isDay('1999-12-31'), false, 'before the app existed');
});

test('a season is a calendar year and a week starts on Monday', () => {
  assert.equal(seasonOf('2026-12-24'), 2026);
  assert.equal(weekStart('2026-12-24'), '2026-12-21');
  assert.equal(weekStart('2026-12-21'), '2026-12-21');
  assert.equal(weekStart('2026-12-27'), '2026-12-21');
});
