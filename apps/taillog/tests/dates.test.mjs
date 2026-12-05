import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, addMonths, assertDateKey, dateKey, daysBetween, daysInMonth, endOfMonth, fromDateKey, isLeapYear, nextDueDate,
} from '../src/domain/index.ts';

test('addMonths clamps to the last day of the target month', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2024-01-31', 1), '2024-02-29');
  assert.equal(addMonths('2026-03-31', 1), '2026-04-30');
  assert.equal(addMonths('2024-02-29', 12), '2025-02-28');
  assert.equal(addMonths('2026-03-31', -1), '2026-02-28');
  assert.equal(addMonths('2026-12-15', 2), '2027-02-15');
  assert.equal(addMonths('2026-11-30', 3), '2027-02-28');
  assert.equal(addMonths('2026-05-10', 0), '2026-05-10');
  assert.equal(addMonths('2026-01-15', 24), '2028-01-15');
});

test('endOfMonth handles every month length and leap years', () => {
  assert.equal(endOfMonth('2026-01-01'), '2026-01-31');
  assert.equal(endOfMonth('2026-02-10'), '2026-02-28');
  assert.equal(endOfMonth('2024-02-10'), '2024-02-29');
  assert.equal(endOfMonth('2026-04-30'), '2026-04-30');
  assert.equal(endOfMonth('2026-12-05'), '2026-12-31');
  assert.equal(daysInMonth(2100, 2), 28);
  assert.equal(daysInMonth(2000, 2), 29);
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2100), false);
});

test('next due date: end-of-month rule from the brief examples', () => {
  assert.equal(nextDueDate('2026-01-31', 1, true), '2026-02-28');
  assert.equal(nextDueDate('2026-03-15', 12, true), '2027-03-31');
  assert.equal(nextDueDate('2023-02-28', 12, true), '2024-02-29');
  assert.equal(nextDueDate('2023-02-28', 12, false), '2024-02-28');
  assert.equal(nextDueDate('2024-02-29', 12, false), '2025-02-28');
  assert.equal(nextDueDate('2024-02-29', 12, true), '2025-02-28');
  assert.equal(nextDueDate('2024-01-31', 1, true), '2024-02-29');
  assert.equal(nextDueDate('2026-05-10', 24, true), '2028-05-31');
  assert.equal(nextDueDate('2026-11-30', 3, false), '2027-02-28');
  assert.equal(nextDueDate('2027-12-31', 2, true), '2028-02-29');
  assert.equal(nextDueDate('2026-03-15', 12, false), '2027-03-15');
});

test('daysBetween and addDays have no time-zone or leap drift', () => {
  assert.equal(daysBetween('2026-03-01', '2026-03-31'), 30);
  assert.equal(daysBetween('2026-03-31', '2026-03-01'), -30);
  assert.equal(daysBetween('2024-02-28', '2024-03-01'), 2);
  assert.equal(daysBetween('2025-02-28', '2025-03-01'), 1);
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2); // US spring-forward weekend
  assert.equal(daysBetween('2026-10-31', '2026-11-02'), 2);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2024-02-28', 1), '2024-02-29');
  assert.equal(addDays('2027-03-31', -30), '2027-03-01');
});

test('date keys are validated strictly', () => {
  assert.equal(assertDateKey('2026-12-04'), '2026-12-04');
  for (const bad of ['2026-02-30', '2026-13-01', '2026-1-1', '', '2026/12/04', '1800-01-01', '2026-00-10', '2023-02-29']) {
    assert.throws(() => assertDateKey(bad), RangeError, bad);
  }
  assert.equal(dateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(dateKey(fromDateKey('2026-03-08')), '2026-03-08');
});
