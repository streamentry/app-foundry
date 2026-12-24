import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, atLocal, dateOf, dateText, daysBetween, isDate, shortDate, weekdayName } from '../src/domain/dates.ts';

test('calendar arithmetic ignores clock changes and month ends', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-03-01', '2026-04-01'), 31);
  assert.equal(weekdayName('2026-12-24'), 'Thursday');
});
test('only real dates are dates', () => {
  assert.ok(isDate('2028-02-29'));
  for (const v of ['2026-02-29', '2026-13-01', '2026-1-1', '', null, 5]) assert.equal(isDate(v), false, String(v));
});
test('a local date survives the trip through a moment', () => {
  for (const m of [0, 1, 719, 1439]) assert.equal(dateOf(atLocal('2026-10-25', m)), '2026-10-25');
});
test('near dates are words, others carry the year only when it differs', () => {
  assert.deepEqual([-1, 0, 1].map((n) => dateText(addDays('2026-12-24', n), '2026-12-24')), ['Yesterday', 'Today', 'Tomorrow']);
  assert.equal(dateText('2026-12-09', '2026-12-24'), 'Wed 9 Dec');
  assert.equal(dateText('2027-01-02', '2026-12-24'), 'Sat 2 Jan 2027');
  assert.equal(shortDate('2026-12-09'), '9 Dec');
});
