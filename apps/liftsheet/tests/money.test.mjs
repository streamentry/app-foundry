import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  deviceDecimalSeparator, formatMinor, formatMinorForEdit, formatMinutes, formatQuantity, formatRatePercent, normalizeDecimalInput,
  parseMarkupPercent, parseMinutes, parseMoney, parseQuantity, parseRatePercent, plainMinor, roundHalfUp, taxMinor,
} from '../src/domain/index.ts';

test('parseMoney reads strict amounts into integer cents', () => {
  assert.equal(parseMoney('125'), 12_500);
  assert.equal(parseMoney('1,250.00'), 125_000);
  assert.equal(parseMoney('0.5'), 50);
  assert.equal(parseMoney('0.05'), 5);
  assert.equal(parseMoney('  99.9 '), 9_990);
  assert.equal(parseMoney(''), null);
  assert.equal(parseMoney('   '), null);
});

test('parseMoney rejects negatives, extra decimals, letters and absurd sizes', () => {
  for (const bad of ['-5', '1.234', 'abc', '12..5', '1,25', '$5', '1e3', '100000000.01']) {
    assert.throws(() => parseMoney(bad), RangeError, bad);
  }
  assert.equal(parseMoney('100000000'), 10_000_000_000);
});

test('parseMoney follows the device comma separator but still validates', () => {
  assert.equal(parseMoney('125,50', ','), 12_550);
  assert.equal(parseMoney('1.250,5', ','), 125_050);
  assert.equal(parseMoney('12.5', ','), 1_250);
  assert.throws(() => parseMoney('1,2,3', ','), RangeError);
});

test('parseQuantity reads hundredths and rejects zero and junk', () => {
  assert.equal(parseQuantity('2'), 200);
  assert.equal(parseQuantity('2.5'), 250);
  assert.equal(parseQuantity('0.25'), 25);
  assert.equal(parseQuantity('0,5', ','), 50);
  for (const bad of ['0', '0.00', '-1', '1.234', '', 'x']) assert.throws(() => parseQuantity(bad), RangeError, bad);
  assert.equal(formatQuantity(200), '2');
  assert.equal(formatQuantity(250), '2.5');
  assert.equal(formatQuantity(25), '0.25');
  assert.equal(formatQuantity(250, ','), '2,5');
});

test('parseMinutes accepts h:mm and whole hours, formatMinutes shows h:mm', () => {
  assert.equal(parseMinutes('1:30'), 90);
  assert.equal(parseMinutes('0:45'), 45);
  assert.equal(parseMinutes('2'), 120);
  assert.equal(parseMinutes(' 10:05 '), 605);
  assert.equal(parseMinutes('999:59'), 59_999);
  for (const bad of ['0:00', '0', '1:60', '1.5', '1000', '-1', '', '1:5', 'a']) assert.throws(() => parseMinutes(bad), RangeError, bad);
  assert.equal(formatMinutes(90), '1:30');
  assert.equal(formatMinutes(45), '0:45');
  assert.equal(formatMinutes(600), '10:00');
  assert.equal(formatMinutes(59_999), '999:59');
});

test('tax and markup percentages become basis points', () => {
  assert.equal(parseRatePercent(''), 0);
  assert.equal(parseRatePercent('8.25'), 825);
  assert.equal(parseRatePercent('100'), 10_000);
  assert.throws(() => parseRatePercent('100.01'), RangeError);
  assert.throws(() => parseRatePercent('-1'), RangeError);
  assert.equal(parseMarkupPercent('25'), 2_500);
  assert.equal(parseMarkupPercent('12.5'), 1_250);
  assert.equal(parseMarkupPercent('500'), 50_000);
  assert.throws(() => parseMarkupPercent('500.01'), RangeError);
  assert.equal(formatRatePercent(825), '8.25');
  assert.equal(formatRatePercent(800), '8');
});

test('formatting keeps exact cents', () => {
  assert.equal(formatMinor(123_456), '1,234.56');
  assert.equal(formatMinor(5), '0.05');
  assert.equal(plainMinor(123_456), '1234.56');
  assert.equal(formatMinorForEdit(125_000), '1250.00');
  assert.equal(formatMinorForEdit(125_000, ','), '1250,00');
});

test('rounding is half-up and exact through BigInt', () => {
  assert.equal(roundHalfUp(5n, 2n), 3);
  assert.equal(roundHalfUp(4n, 2n), 2);
  assert.equal(roundHalfUp(7n, 3n), 2);
  assert.equal(taxMinor(24_625, 825), 2_032);
  assert.equal(taxMinor(10_000, 0), 0);
  assert.equal(taxMinor(1, 5_000), 1);
  assert.throws(() => roundHalfUp(-1n, 2n), RangeError);
  assert.throws(() => roundHalfUp(1n, 0n), RangeError);
});

test('decimal input helpers', () => {
  assert.equal(normalizeDecimalInput('125,50', ','), '125.50');
  assert.equal(normalizeDecimalInput('125,50', '.'), '125,50');
  assert.ok(['.', ','].includes(deviceDecimalSeparator()));
});
