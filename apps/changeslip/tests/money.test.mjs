import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assertDateKey, formatCurrency, formatMinor, formatQuantity, formatRatePercent, lineTotalMinor, makeLineItem,
  mulDivRoundHalfUp, newId, parseMoney, parseQuantity, parseRatePercent, plainMinor, taxMinor,
} from '../src/domain/index.ts';

test('parseMoney is strict: integer cents, at most 2 decimals, no negatives', () => {
  assert.equal(parseMoney(''), null);
  assert.equal(parseMoney('  '), null);
  assert.equal(parseMoney('120'), 12_000);
  assert.equal(parseMoney('120.5'), 12_050);
  assert.equal(parseMoney('1,250.00'), 125_000);
  assert.equal(parseMoney('0.07'), 7);
  assert.equal(parseMoney('100,000,000.00'), 10_000_000_000);
  for (const bad of ['-5', '+5', '1.234', '1e3', '12,34', '1,25', '$5', '5.', '.5', 'abc', '100,000,000.01']) {
    assert.throws(() => parseMoney(bad), RangeError, bad);
  }
});

test('formatMinor and plainMinor use fixed 2 decimals', () => {
  assert.equal(formatMinor(123_456), '1,234.56');
  assert.equal(formatMinor(5), '0.05');
  assert.equal(formatMinor(-33_016), '-330.16');
  assert.equal(plainMinor(123_456), '1234.56');
  assert.equal(plainMinor(0), '0.00');
  assert.equal(formatCurrency(33_016, 'USD', 'en-US'), '$330.16');
  assert.equal(formatCurrency(-33_016, 'USD', 'en-US'), '-$330.16');
  assert.equal(formatCurrency(100, 'JPY', 'en-US'), '¥1.00');
  assert.match(formatCurrency(1234, 'ZZZZ', 'en-US'), /^ZZZZ 12\.34$/);
});

test('parseQuantity gives hundredths and rejects zero and over-precision', () => {
  assert.equal(parseQuantity('1'), 100);
  assert.equal(parseQuantity('1.5'), 150);
  assert.equal(parseQuantity('0.25'), 25);
  assert.equal(parseQuantity('0.05'), 5);
  assert.equal(parseQuantity('999999.99'), 99_999_999);
  for (const bad of ['0', '0.00', '-1', '1.234', '1,000', '', 'x', '1000000']) assert.throws(() => parseQuantity(bad), RangeError, bad);
  assert.equal(formatQuantity(200), '2');
  assert.equal(formatQuantity(150), '1.5');
  assert.equal(formatQuantity(25), '0.25');
  assert.equal(formatQuantity(5), '0.05');
  assert.equal(formatQuantity(10), '0.1');
});

test('tax rate in basis points', () => {
  assert.equal(parseRatePercent(''), 0);
  assert.equal(parseRatePercent('8.25'), 825);
  assert.equal(parseRatePercent('8'), 800);
  assert.equal(parseRatePercent('100'), 10_000);
  assert.throws(() => parseRatePercent('100.01'), RangeError);
  assert.throws(() => parseRatePercent('-1'), RangeError);
  assert.throws(() => parseRatePercent('8.255'), RangeError);
  assert.equal(formatRatePercent(825), '8.25');
  assert.equal(formatRatePercent(800), '8');
});

test('line total is round-half-up(qty x price / 100) in integer cents', () => {
  assert.equal(lineTotalMinor(150, 333), 500); // 499.5 rounds up
  assert.equal(lineTotalMinor(250, 1001), 2503); // 2502.5 rounds up
  assert.equal(lineTotalMinor(1, 50), 1); // 0.5 cent rounds up
  assert.equal(lineTotalMinor(1, 49), 0); // 0.49 cent rounds down
  assert.equal(lineTotalMinor(33, 1000), 330);
  assert.equal(lineTotalMinor(100, 1999), 1999);
  assert.equal(lineTotalMinor(250, 12_000), 30_000);
  assert.equal(lineTotalMinor(1_000, 0), 0);
});

test('rounding is exact even where floats would drift', () => {
  // 0.1 + 0.2 style cases: 3 x 0.10 and 7 x 1.15 must be exact.
  assert.equal(lineTotalMinor(300, 10), 30);
  assert.equal(lineTotalMinor(700, 115), 805);
  // The raw product 9e9 x 9,000,000,001 is far past 2^53; BigInt keeps the quotient exact.
  assert.equal(mulDivRoundHalfUp(9_000_000_000, 9_000_000_001, 10_000), 8_100_000_000_900_000);
  assert.throws(() => mulDivRoundHalfUp(-1, 5, 100), RangeError);
  assert.throws(() => mulDivRoundHalfUp(1.5, 5, 100), RangeError);
  assert.throws(() => mulDivRoundHalfUp(1, 5, 0), RangeError);
});

test('tax is round-half-up(subtotal x bps / 10,000)', () => {
  assert.equal(taxMinor(10_000, 825), 825);
  assert.equal(taxMinor(333, 825), 27); // 27.4725
  assert.equal(taxMinor(30_500, 825), 2516); // 2516.25
  assert.equal(taxMinor(1, 5000), 1); // 0.5 rounds up
  assert.equal(taxMinor(6, 825), 0); // 0.495 rounds down
  assert.equal(taxMinor(12_345, 0), 0);
  assert.equal(taxMinor(12_345, 10_000), 12_345);
});

test('a line whose total exceeds the money cap is rejected', () => {
  const huge = { id: 'x', description: 'Huge', qtyHundredths: 99_999_999, unit: 'ea', unitPriceMinor: 10_000_000_000 };
  assert.throws(() => makeLineItem(huge), /too large/);
  assert.throws(() => makeLineItem({ ...huge, qtyHundredths: 0, unitPriceMinor: 1 }), RangeError);
  assert.throws(() => makeLineItem({ ...huge, qtyHundredths: 1.5, unitPriceMinor: 1 }), RangeError);
  assert.throws(() => makeLineItem({ ...huge, qtyHundredths: 1, unitPriceMinor: -1 }), RangeError);
  assert.throws(() => makeLineItem({ ...huge, qtyHundredths: 1, unitPriceMinor: 0.5 }), RangeError);
  assert.equal(makeLineItem({ ...huge, qtyHundredths: 100, unitPriceMinor: 500 }).unitPriceMinor, 500);
});

test('date keys reject impossible dates; ids are unique', () => {
  assert.equal(assertDateKey('2028-02-29'), '2028-02-29');
  assert.throws(() => assertDateKey('2027-02-29'), RangeError);
  assert.throws(() => assertDateKey('2026-1-01'), RangeError);
  assert.throws(() => assertDateKey('2026-13-01'), RangeError);
  assert.notEqual(newId('co', 1, () => 0.1), newId('co', 1, () => 0.2));
});
