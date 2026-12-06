import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, assertDateKey, dateKey, eachDate, fromDateKey, hasWeekday, isDateKey, MASK_ALL, MASK_MON_FRI, monthRange,
  toggleWeekday, weekdayOf, weekdaysIn, weekOrder, newId,
} from '../src/domain/index.ts';
import { at } from './helpers.mjs';

test('isDateKey accepts real calendar dates only', () => {
  assert.equal(isDateKey('2026-12-06'), true);
  assert.equal(isDateKey('2028-02-29'), true);
  assert.equal(isDateKey('2027-02-29'), false);
  assert.equal(isDateKey('2026-13-01'), false);
  assert.equal(isDateKey('2026-1-1'), false);
  assert.equal(isDateKey(20261206), false);
  assert.throws(() => assertDateKey('nope', 'Date'), RangeError);
});

test('dateKey uses the local calendar date and round-trips', () => {
  assert.equal(dateKey(at(2026, 12, 6, 23, 59)), '2026-12-06');
  assert.equal(dateKey(at(2026, 1, 1, 0, 0)), '2026-01-01');
  assert.equal(dateKey(fromDateKey('2026-03-08')), '2026-03-08');
});

test('addDays crosses month, year and leap boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('weekdayOf: 2026-12-06 is a Sunday, 2026-12-07 a Monday', () => {
  assert.equal(weekdayOf('2026-12-06'), 0);
  assert.equal(weekdayOf('2026-12-07'), 1);
  assert.equal(weekdayOf('2026-12-12'), 6);
});

test('eachDate is inclusive, ascending, empty when reversed and capped', () => {
  assert.deepEqual(eachDate('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  assert.deepEqual(eachDate('2026-12-02', '2026-12-01'), []);
  assert.throws(() => eachDate('2000-01-01', '2030-01-01'), RangeError);
});

test('monthRange', () => {
  assert.deepEqual(monthRange('2026-02-15'), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(monthRange('2028-02-10'), { from: '2028-02-01', to: '2028-02-29' });
  assert.deepEqual(monthRange('2026-12-06'), { from: '2026-12-01', to: '2026-12-31' });
});

test('weekday masks', () => {
  assert.equal(MASK_MON_FRI, 62);
  assert.deepEqual(weekdaysIn(MASK_MON_FRI), [1, 2, 3, 4, 5]);
  assert.equal(hasWeekday(MASK_MON_FRI, 0), false);
  assert.equal(hasWeekday(MASK_MON_FRI, 3), true);
  assert.equal(toggleWeekday(MASK_MON_FRI, 0), 63);
  assert.equal(toggleWeekday(63, 0), 62);
  assert.deepEqual(weekdaysIn(MASK_ALL), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(weekOrder(1), [1, 2, 3, 4, 5, 6, 0]);
  assert.deepEqual(weekOrder(6), [6, 0, 1, 2, 3, 4, 5]);
});

test('newId is unique across a burst and passes id validation', () => {
  const ids = new Set(Array.from({ length: 2000 }, () => newId('v', 1)));
  assert.equal(ids.size, 2000);
  assert.match([...ids][0], /^v_[a-z0-9]+$/);
});
