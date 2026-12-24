import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays,
  dayOf,
  daysBetween,
  isDay,
  monthOf,
  readDigits,
  digitsOf,
  showDay,
  weekdayOf,
} from '../src/domain/dates.ts';

test('a day is the local calendar date, not the UTC one', () => {
  assert.equal(dayOf(new Date(2026, 11, 24, 23, 59).getTime()), '2026-12-24');
  assert.equal(dayOf(new Date(2026, 11, 25, 0, 1).getTime()), '2026-12-25');
});

test('day arithmetic crosses months, years and clock changes', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
  assert.equal(daysBetween('2026-12-24', '2026-12-20'), -4);
  assert.equal(daysBetween('2026-10-24', '2026-10-26'), 2);
  assert.equal(monthOf('2026-12-24'), '2026-12');
  assert.equal(weekdayOf('2026-12-24'), 4);
});

test('only real dates are days', () => {
  assert.equal(isDay('2026-02-28'), true);
  assert.equal(isDay('2026-02-30'), false);
  assert.equal(isDay('2026-13-01'), false);
  assert.equal(isDay('2026-1-01'), false);
  assert.equal(isDay(20261224), false);
  assert.equal(isDay('1999-12-31'), false);
});

test('four digits are day and month in the order of the shop', () => {
  assert.deepEqual(readDigits('0301', 'DMY', '2026-12-24'), { day: '2027-01-03' });
  assert.deepEqual(readDigits('0301', 'MDY', '2026-12-24'), { day: '2027-03-01' });
  assert.deepEqual(readDigits('2812', 'DMY', '2026-12-24'), { day: '2026-12-28' });
});

test('the year is the one that puts the date nearest ahead, allowing for stock already past it', () => {
  // Found on the shelf three days late: still this year, so it shows as overdue.
  assert.deepEqual(readDigits('2112', 'DMY', '2026-12-24'), { day: '2026-12-21' });
  // Thirty days back is the limit; older than that means next year.
  assert.deepEqual(readDigits('2411', 'DMY', '2026-12-24'), { day: '2026-11-24' });
  assert.deepEqual(readDigits('2311', 'DMY', '2026-12-24'), { day: '2027-11-23' });
  // Nine months ahead is nine months ahead, not last autumn.
  assert.deepEqual(readDigits('0110', 'DMY', '2026-12-24'), { day: '2027-10-01' });
  assert.deepEqual(readDigits('1503', 'DMY', '2026-01-10'), { day: '2026-03-15' });
  assert.deepEqual(readDigits('2012', 'DMY', '2027-01-05'), { day: '2026-12-20' });
});

test('29 February lands in a leap year', () => {
  assert.deepEqual(readDigits('2902', 'DMY', '2026-12-24'), { day: '2028-02-29' });
  assert.deepEqual(readDigits('0229', 'MDY', '2028-01-10'), { day: '2028-02-29' });
});

test('six and eight digits carry their own year', () => {
  assert.deepEqual(readDigits('150329', 'DMY', '2026-12-24'), { day: '2029-03-15' });
  assert.deepEqual(readDigits('03152029', 'MDY', '2026-12-24'), { day: '2029-03-15' });
  assert.deepEqual(readDigits('15032029', 'DMY', '2026-12-24'), { day: '2029-03-15' });
});

test('unfinished and impossible entries say which they are', () => {
  assert.deepEqual(readDigits('', 'DMY', '2026-12-24'), { problem: 'short' });
  assert.deepEqual(readDigits('031', 'DMY', '2026-12-24'), { problem: 'short' });
  assert.deepEqual(readDigits('03012', 'DMY', '2026-12-24'), { problem: 'short' });
  assert.deepEqual(readDigits('3102', 'DMY', '2026-12-24'), { problem: 'wrong' });
  assert.deepEqual(readDigits('1301', 'MDY', '2026-12-24'), { problem: 'wrong' });
  assert.deepEqual(readDigits('0000', 'DMY', '2026-12-24'), { problem: 'wrong' });
  assert.deepEqual(readDigits('290227', 'DMY', '2026-12-24'), { problem: 'wrong' });
  assert.deepEqual(readDigits('12a4', 'DMY', '2026-12-24'), { problem: 'wrong' });
  // A year long past is a typing slip, not stock.
  assert.deepEqual(readDigits('010119', 'DMY', '2026-12-24'), { problem: 'wrong' });
});

test('a date is shown in the order of the shop, with the year only when it is not this one', () => {
  assert.equal(showDay('2026-12-28', 'DMY', '2026-12-24'), '28 Dec');
  assert.equal(showDay('2026-12-28', 'MDY', '2026-12-24'), 'Dec 28');
  assert.equal(showDay('2027-01-03', 'DMY', '2026-12-24'), '3 Jan 2027');
  assert.equal(showDay('2027-01-03', 'MDY', '2026-12-24'), 'Jan 3, 2027');
});

test('a saved date goes back into the keypad as the digits that give it again', () => {
  for (const [day, order, today] of [
    ['2026-12-28', 'DMY', '2026-12-24'],
    ['2027-01-03', 'MDY', '2026-12-24'],
    ['2029-03-15', 'DMY', '2026-12-24'],
    ['2026-10-01', 'DMY', '2026-12-24'],
    ['2028-02-29', 'MDY', '2026-12-24'],
  ]) {
    assert.deepEqual(readDigits(digitsOf(day, order, today), order, today), { day });
  }
  assert.equal(digitsOf('2026-12-28', 'DMY', '2026-12-24'), '2812');
  assert.equal(digitsOf('2026-10-01', 'DMY', '2026-12-24'), '01102026');
});
