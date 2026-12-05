import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, assertDateKey } from '../src/domain/dates.ts';
import { ceilDiv, cleanText, parseScaled, plainScaled, roundDiv } from '../src/domain/text.ts';
import {
  bundlesBox, decimalFeetBox, feetBox, formatCenti, formatLength, formatMoney, formatPercent, formatRun, inchBox, metresBox,
  moneyBox, parseBundlesPerSquare, parseDecimalFeet, parseFeetInches, parseMetres, parseMoney, parsePercent, parseQuantity,
  percentBox, quantityBox,
} from '../src/domain/units.ts';

test('roundDiv rounds half up and ceilDiv rounds up', () => {
  assert.equal(roundDiv(5, 2), 3);
  assert.equal(roundDiv(4, 2), 2);
  assert.equal(roundDiv(49, 100), 0);
  assert.equal(roundDiv(50, 100), 1);
  assert.equal(ceilDiv(30, 10), 3);
  assert.equal(ceilDiv(31, 10), 4);
  assert.equal(ceilDiv(0, 10), 0);
});

test('parseScaled is strict', () => {
  assert.equal(parseScaled('12', 0, 'x'), 12);
  assert.equal(parseScaled('1,250.25', 2, 'x'), 125025);
  assert.equal(parseScaled(' 7.5 ', 2, 'x'), 750);
  assert.equal(parseScaled('', 2, 'x'), null);
  for (const bad of ['-1', '1e2', '12.345', 'abc', '1,25', '.5', '5.', '0x10', '1 2']) {
    assert.throws(() => parseScaled(bad, 2, 'x'), RangeError, bad);
  }
  assert.throws(() => parseScaled('1.5', 0, 'Feet'), /whole numbers/);
  assert.equal(plainScaled(125025, 2), '1250.25');
  assert.equal(plainScaled(5, 2), '0.05');
});

test('feet and inches parse to tenths of an inch', () => {
  assert.equal(parseFeetInches('24', '6.5'), 2945);
  assert.equal(parseFeetInches('', '6'), 60);
  assert.equal(parseFeetInches('30', ''), 3600);
  assert.equal(parseFeetInches('', ''), null);
  assert.equal(parseFeetInches('3', '11.9'), 479);
  assert.throws(() => parseFeetInches('3', '12'), /under 12/);
  assert.throws(() => parseFeetInches('3', '6.25'), /decimal place/);
  assert.throws(() => parseFeetInches('-3', '0'), RangeError);
  assert.equal(feetBox(2945), '24');
  assert.equal(inchBox(2945), '6.5');
  assert.equal(inchBox(2880), '');
});

test('decimal feet and metres convert with half-up rounding', () => {
  assert.equal(parseDecimalFeet('12.5'), 1500);
  assert.equal(parseDecimalFeet('12.34'), 1481); // 1480.8
  assert.equal(parseDecimalFeet(''), null);
  assert.equal(parseMetres('3.00'), 1181); // 1181.1
  assert.equal(parseMetres('7.47'), 2941); // 2940.9
  assert.throws(() => parseMetres('7.471'), RangeError);
  assert.equal(decimalFeetBox(1500), '12.50');
  assert.equal(metresBox(2941), '7.47');
});

test('length formatting is explicit and locale grouped', () => {
  assert.equal(formatLength(2945, 'imperial', 'en-US'), '24 ft 6.5 in');
  assert.equal(formatLength(2880, 'imperial', 'en-US'), '24 ft');
  assert.equal(formatLength(60, 'imperial', 'en-US'), '0 ft 6 in');
  assert.equal(formatLength(144000, 'imperial', 'en-US'), '1,200 ft');
  assert.equal(formatLength(2941, 'metric', 'en-US'), '7.47 m');
  assert.equal(formatRun(9600, 'imperial', 'en-US'), '80.00 ft');
  assert.equal(formatRun(9600, 'metric', 'en-US'), '24.38 m');
});

test('money uses integer cents', () => {
  assert.equal(parseMoney('1,250.5'), 125050);
  assert.equal(parseMoney('0'), 0);
  assert.equal(parseMoney(''), null);
  assert.throws(() => parseMoney('12.345'), RangeError);
  assert.throws(() => parseMoney('-5'), RangeError);
  assert.throws(() => parseMoney('999999999999'), /too large/);
  assert.equal(moneyBox(125050), '1250.50');
  assert.equal(moneyBox(null), '');
  assert.equal(formatMoney(123456, '$', 'en-US'), '$1,234.56');
  assert.equal(formatMoney(5, '€', 'en-US'), '€0.05');
});

test('percent, quantity and bundles-per-square entry', () => {
  assert.equal(parsePercent('7.25', 'Tax'), 725);
  assert.equal(parsePercent('10', 'Waste'), 1000);
  assert.throws(() => parsePercent('101', 'Tax'), /100 % or less/);
  assert.throws(() => parsePercent('50.01', 'Waste', 5000), /50 % or less/);
  assert.equal(percentBox(1000), '10');
  assert.equal(percentBox(725), '7.25');
  assert.equal(percentBox(0), '0');
  assert.equal(formatPercent(725, 'en-US'), '7.25 %');
  assert.equal(formatPercent(1000, 'en-US'), '10 %');
  assert.equal(parseQuantity('2.5'), 250);
  assert.equal(quantityBox(250), '2.5');
  assert.equal(quantityBox(100), '1');
  assert.equal(formatCenti(123456, 'en-US'), '1,234.56');
  assert.equal(parseBundlesPerSquare('3'), 30);
  assert.equal(parseBundlesPerSquare('3.3'), 33);
  assert.throws(() => parseBundlesPerSquare('0.5'), /1 to 10/);
  assert.throws(() => parseBundlesPerSquare('11'), /1 to 10/);
  assert.equal(bundlesBox(30), '3');
  assert.equal(bundlesBox(33), '3.3');
});

test('dates and text cleaning', () => {
  assert.equal(addDays('2026-12-05', 30), '2027-01-04');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.throws(() => assertDateKey('2026-02-30'), /does not exist/);
  assert.throws(() => assertDateKey('12/05/2026'), RangeError);
  assert.equal(cleanText('  Roof\u0007 A ', 20, 'x'), 'Roof A');
  assert.throws(() => cleanText('  ', 20, 'Name', true), /required/);
  assert.throws(() => cleanText('x'.repeat(21), 20, 'Name'), /20 characters/);
});
