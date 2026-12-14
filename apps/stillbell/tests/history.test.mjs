import test from 'node:test';
import assert from 'node:assert/strict';
import { recentSits, weekColumns, weekdayLetter, weekdayName } from '../src/history.ts';

const TODAY = '2026-12-15';
const entry = (id, day, seconds, completed = true) => ({ id, day, seconds, completed });

test('week columns run oldest first, today-6 to today, with floored minutes', () => {
  const log = [
    entry('a', '2026-12-09', 600),
    entry('b', '2026-12-12', 119),
    entry('c', '2026-12-15', 1500),
    entry('d', '2026-12-15', 90, false),
    entry('old', '2026-12-08', 3600),
    entry('future', '2026-12-16', 3600),
  ];
  const cols = weekColumns(log, TODAY);
  assert.equal(cols.length, 7);
  assert.deepEqual(cols.map((c) => c.day), ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15']);
  assert.deepEqual(cols.map((c) => c.minutes), [10, 0, 0, 1, 0, 0, 26]);
  assert.deepEqual(cols.map((c) => c.isToday), [false, false, false, false, false, false, true]);
});

test('week columns cross a month and year boundary', () => {
  const cols = weekColumns([], '2026-01-03');
  assert.deepEqual(cols.map((c) => c.day), ['2025-12-28', '2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03']);
});

test('recent sits are newest first, limited, and never mutate the input', () => {
  const log = [entry('a', '2026-12-01', 600), entry('b', '2026-12-02', 600), entry('c', '2026-12-03', 600, false)];
  const before = JSON.stringify(log);
  assert.deepEqual(recentSits(log, 2).map((e) => e.id), ['c', 'b']);
  assert.deepEqual(recentSits(log, 10).map((e) => e.id), ['c', 'b', 'a']);
  assert.deepEqual(recentSits(log, 0), []);
  assert.deepEqual(recentSits(log, -5), []);
  assert.equal(JSON.stringify(log), before);
  assert.deepEqual(log.map((e) => e.id), ['a', 'b', 'c']);
});

test('weekday names and letters come from the calendar day', () => {
  assert.equal(weekdayLetter('2026-12-14'), 'M');
  assert.equal(weekdayLetter('2026-12-20'), 'S');
  assert.equal(weekdayLetter('2026-12-15'), 'T');
  assert.equal(weekdayName('2026-12-14'), 'Monday');
  assert.equal(weekdayName('1970-01-01'), 'Thursday');
});

test('recentSits orders by day even when the log is not in day order', () => {
  const log = [
    { id: 'a', day: '2026-12-15', seconds: 600, completed: true },
    { id: 'b', day: '2026-12-10', seconds: 600, completed: true },
    { id: 'c', day: '2026-12-15', seconds: 900, completed: false },
    { id: 'd', day: '2026-12-12', seconds: 600, completed: true },
  ];
  assert.deepEqual(recentSits(log, 10).map((e) => e.id), ['c', 'a', 'd', 'b']);
});
