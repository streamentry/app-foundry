import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMonths, assertDateKey, dateKey, daysBetween, fromDateKey, isAfter, reminderMoment } from '../src/domain/dates.ts';
import { formatMoney, parseMoney } from '../src/domain/money.ts';
import { cleanText, newId } from '../src/domain/text.ts';

test('date keys reject impossible or malformed dates', () => {
  assert.equal(assertDateKey('2028-02-29'), '2028-02-29');
  for (const bad of ['2027-02-29', '2026-13-01', '2026-1-01', '26-01-01', '2026-01-01T00:00', '']) {
    assert.throws(() => assertDateKey(bad), RangeError, bad);
  }
});

test('month math clamps to month end and crosses years', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2027-11-30', 3), '2028-02-29');
  assert.equal(addMonths('2026-12-04', 12), '2027-12-04');
  assert.equal(addMonths('2026-03-15', -3), '2025-12-15');
  assert.throws(() => addMonths('2026-01-01', 1.5), RangeError);
});

test('day counts are whole calendar days across DST changes', () => {
  // US DST starts 2026-03-08, ends 2026-11-01; EU 2026-03-29 / 2026-10-25.
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-10-24', '2026-10-26'), 2);
  assert.equal(daysBetween('2026-11-02', '2026-10-31'), -2);
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(isAfter('2026-12-05', '2026-12-04'), true);
  assert.equal(isAfter('2026-12-04', '2026-12-04'), false);
});

test('local date keys round-trip and reminders land on the right local day', () => {
  const noon = fromDateKey('2026-03-08');
  assert.equal(noon.getHours(), 12);
  assert.equal(dateKey(noon), '2026-03-08');
  const at = reminderMoment('2026-03-15', 7, 9);
  assert.equal(dateKey(at), '2026-03-08');
  assert.equal(at.getHours(), 9);
});

test('strict money parsing into integer cents', () => {
  assert.equal(parseMoney(''), null);
  assert.equal(parseMoney(' 350 '), 35000);
  assert.equal(parseMoney('1,250.5'), 125050);
  assert.equal(parseMoney('0.07'), 7);
  for (const bad of ['-5', '1.234', '12,34', 'abc', '1e3', '$5', '1,2345', '.5', '5.']) {
    assert.throws(() => parseMoney(bad), RangeError, bad);
  }
  assert.throws(() => parseMoney('99999999999'), /too large/);
  assert.equal(formatMoney(125050), '1,250.50');
  assert.equal(formatMoney(null), '');
});

test('text cleaning and ids', () => {
  assert.equal(cleanText('  Sea\u0007 Otter ', 60, 'Name'), 'Sea Otter');
  assert.throws(() => cleanText('   ', 60, 'Name', true), /required/);
  assert.throws(() => cleanText('x'.repeat(61), 60, 'Name'), /60 characters/);
  assert.match(newId('ves', 1, () => 0.5), /^ves_1[0-9a-z]{6}$/);
});
