import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayOf, gap, isDay, momentOf, plus, sayDay, sayLeft } from '../src/logic/day.ts';

test('a window is counted over month ends, leap days and new year', () => {
  assert.equal(plus('2026-12-01', 30), '2026-12-31');
  assert.equal(plus('2026-12-15', 30), '2027-01-14');
  assert.equal(plus('2027-01-31', 30), '2027-03-02');
  assert.equal(plus('2028-01-31', 30), '2028-03-01');
  assert.equal(plus('2026-03-01', -1), '2026-02-28');
});

test('clock changes do not add or lose a day', () => {
  // 29 March 2026 has 23 hours in Berlin, 1 November 2026 has 25 in New York.
  assert.equal(plus('2026-03-28', 1), '2026-03-29');
  assert.equal(plus('2026-03-28', 2), '2026-03-30');
  assert.equal(gap('2026-03-28', '2026-03-30'), 2);
  assert.equal(gap('2026-10-31', '2026-11-02'), 2);
  for (let i = 0; i < 800; i += 1) assert.equal(gap('2026-01-01', plus('2026-01-01', i)), i);
});

test('the day is the one on the wall, not in Greenwich', () => {
  assert.equal(dayOf(new Date(2026, 11, 25, 0, 5)), '2026-12-25');
  assert.equal(dayOf(new Date(2026, 11, 25, 23, 55)), '2026-12-25');
  assert.equal(dayOf(new Date(momentOf('2026-03-29', 8))), '2026-03-29');
  assert.equal(new Date(momentOf('2026-11-01', 8)).getHours(), 8);
});

test('only real days are days', () => {
  assert.ok(isDay('2028-02-29'));
  for (const no of [
    '2026-02-29',
    '2026-13-01',
    '2026-1-1',
    '',
    null,
    20261225,
    '2026-12-25T00:00',
    '1999-12-31',
    '2101-01-01',
  ])
    assert.equal(isDay(no), false, String(no));
});

test('days are written with their year only when it is another one', () => {
  assert.equal(sayDay('2026-12-31', '2026-12-25'), '31 Dec');
  assert.equal(sayDay('2027-01-04', '2026-12-25'), '4 Jan 2027');
  assert.equal(sayLeft(0), 'today');
  assert.equal(sayLeft(1), 'tomorrow');
  assert.equal(sayLeft(3), 'in 3 days');
});
