import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('date keys validate calendar dates strictly', () => {
  assert.equal(d.assertDateKey('2028-02-29'), '2028-02-29');
  assert.throws(() => d.assertDateKey('2027-02-29'), /does not exist/);
  assert.throws(() => d.assertDateKey('2026-13-01'), RangeError);
  assert.throws(() => d.assertDateKey('2026-1-1'), /look like/);
  assert.throws(() => d.assertDateKey('1800-01-01'), RangeError);
});

test('daysBetween counts whole calendar days, across month, year and leap days', () => {
  assert.equal(d.daysBetween('2026-12-05', '2026-12-12'), 7);
  assert.equal(d.daysBetween('2026-12-05', '2026-12-05'), 0);
  assert.equal(d.daysBetween('2026-12-05', '2026-12-04'), -1);
  assert.equal(d.daysBetween('2026-12-25', '2027-01-05'), 11);
  assert.equal(d.daysBetween('2028-02-28', '2028-03-01'), 2);
  assert.equal(d.daysBetween('2027-02-28', '2027-03-01'), 1);
});

test('addDays and month helpers', () => {
  assert.equal(d.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(d.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(d.monthOf('2026-12-05'), '2026-12');
  assert.equal(d.shiftMonth('2026-12', 1), '2027-01');
  assert.equal(d.shiftMonth('2026-01', -1), '2025-12');
  assert.throws(() => d.assertMonthKey('2026-13'), RangeError);
});

test('addMonthsClamped keeps the anchor day and clamps to the last day of short months', () => {
  assert.equal(d.addMonthsClamped('2026-01-31', 1, 31), '2026-02-28');
  assert.equal(d.addMonthsClamped('2026-02-28', 1, 31), '2026-03-31');
  assert.equal(d.addMonthsClamped('2028-01-31', 1, 31), '2028-02-29');
  assert.equal(d.addMonthsClamped('2026-03-31', 1, 31), '2026-04-30');
  assert.equal(d.addMonthsClamped('2026-12-15', 1, 15), '2027-01-15');
  assert.equal(d.addMonthsClamped('2026-01-30', 1, 30), '2026-02-28');
});

test('parseMoney is strict, integer cents, no floats', () => {
  assert.equal(d.parseMoney('125'), 12500);
  assert.equal(d.parseMoney('1,250.00'), 125000);
  assert.equal(d.parseMoney('0.10'), 10);
  assert.equal(d.parseMoney('19.9'), 1990);
  assert.equal(d.parseMoney('  '), null);
  assert.throws(() => d.parseMoney('-5'), RangeError);
  assert.throws(() => d.parseMoney('1.234'), RangeError);
  assert.throws(() => d.parseMoney('abc'), RangeError);
  assert.throws(() => d.parseMoney('1e5'), RangeError);
  assert.throws(() => d.parseMoney('999999999999'), /too large/);
});

test('comma-decimal devices accept 125,50 and 1.250,00', () => {
  assert.equal(d.parseMoney('125,50', ','), 12550);
  assert.equal(d.parseMoney('1.250,00', ','), 125000);
  assert.equal(d.parseMoney('12.5', ','), 1250);
});

test('money formatting', () => {
  assert.equal(d.formatMinor(123456), '1,234.56');
  assert.equal(d.plainMinor(123456), '1234.56');
  assert.equal(d.plainMinor(-5), '-0.05');
  assert.equal(d.formatCurrency(21050, 'USD', 'en-US'), '$210.50');
  assert.equal(d.formatCurrency(5, 'ZZZ1'), 'ZZZ1 0.05');
});

test('forms report which field is wrong', () => {
  assert.throws(() => d.moneyField('x', 'Billed amount', '.'), /Billed amount:/);
  assert.throws(() => d.moneyField('', 'Billed amount', '.'), /required/);
  assert.equal(d.moneyField('', 'Optional', '.', false), 0);
});
