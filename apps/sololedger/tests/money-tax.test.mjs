import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('tax included: tax = round(gross x bps / (10000 + bps)), net = gross - tax', () => {
  assert.deepEqual(d.lineAmounts(12000, 2000, 'includes'), { netMinor: 10000, taxMinor: 2000, grossMinor: 12000 });
  // 1000 x 825 / 10825 = 76.2125 -> 76
  assert.deepEqual(d.lineAmounts(1000, 825, 'includes'), { netMinor: 924, taxMinor: 76, grossMinor: 1000 });
  // 105 x 1000 / 11000 = 9.545 -> 10
  assert.deepEqual(d.lineAmounts(105, 1000, 'includes'), { netMinor: 95, taxMinor: 10, grossMinor: 105 });
});

test('tax excluded: tax = round(net x bps / 10000), gross = net + tax', () => {
  assert.deepEqual(d.lineAmounts(12000, 2000, 'excludes'), { netMinor: 12000, taxMinor: 2400, grossMinor: 14400 });
  // 1000 x 825 / 10000 = 82.5 -> half up 83
  assert.deepEqual(d.lineAmounts(1000, 825, 'excludes'), { netMinor: 1000, taxMinor: 83, grossMinor: 1083 });
  // 999 x 825 / 10000 = 82.4175 -> 82
  assert.deepEqual(d.lineAmounts(999, 825, 'excludes'), { netMinor: 999, taxMinor: 82, grossMinor: 1081 });
});

test('exact halves round up, once per line', () => {
  // 11 x 10000 / 20000 = 5.5 -> 6
  assert.deepEqual(d.lineAmounts(11, 10000, 'includes'), { netMinor: 5, taxMinor: 6, grossMinor: 11 });
  // 1 x 5000 / 10000 = 0.5 -> 1
  assert.equal(d.lineAmounts(1, 5000, 'excludes').taxMinor, 1);
  // 1 x 4999 / 10000 = 0.4999 -> 0
  assert.equal(d.lineAmounts(1, 4999, 'excludes').taxMinor, 0);
});

test('zero rate has no tax in either mode', () => {
  assert.deepEqual(d.lineAmounts(777, 0, 'includes'), { netMinor: 777, taxMinor: 0, grossMinor: 777 });
  assert.deepEqual(d.lineAmounts(777, 0, 'excludes'), { netMinor: 777, taxMinor: 0, grossMinor: 777 });
});

test('the largest amount at 100 percent stays exact', () => {
  assert.equal(d.lineAmounts(d.MAX_MONEY_MINOR, 10000, 'includes').taxMinor, 5_000_000_000);
  assert.equal(d.lineAmounts(d.MAX_MONEY_MINOR, 10000, 'excludes').grossMinor, 20_000_000_000);
});

test('signed gross is positive for income and negative for expense', () => {
  assert.equal(d.signedGrossMinor({ amountMinor: 12000, taxBps: 2000, taxMode: 'excludes', kind: 'income' }), 14400);
  assert.equal(d.signedGrossMinor({ amountMinor: 12000, taxBps: 2000, taxMode: 'excludes', kind: 'expense' }), -14400);
});

test('the working is shown with plain numbers', () => {
  assert.equal(d.taxFormula({ amountMinor: 12000, taxBps: 2000, taxMode: 'includes' }), 'tax = 120.00 x 2000 / 12000 = 20.00, rounded half up');
  assert.equal(d.taxFormula({ amountMinor: 1000, taxBps: 825, taxMode: 'excludes' }), 'tax = 10.00 x 825 / 10000 = 0.83, rounded half up');
  assert.equal(d.taxFormula({ amountMinor: 1000, taxBps: 0, taxMode: 'includes' }), 'No tax: net = gross');
});

test('strict money parsing', () => {
  assert.equal(d.parseMoney('12.5'), 1250);
  assert.equal(d.parseMoney('1,250.00'), 125000);
  assert.equal(d.parseMoney('0'), 0);
  assert.equal(d.parseMoney('  '), null);
  assert.equal(d.parseMoney('125,50', ','), 12550);
  assert.equal(d.parseMoney('1.250,5', ','), 125050);
  for (const bad of ['12.345', '-5', 'abc', '1e3', '1,2,3', '99999999999']) assert.throws(() => d.parseMoney(bad), RangeError, bad);
});

test('money text formats are exact', () => {
  assert.equal(d.formatMinor(123456), '1,234.56');
  assert.equal(d.plainMinor(123456), '1234.56');
  assert.equal(d.plainMinor(5), '0.05');
  assert.equal(d.formatMinor(-5), '-0.05');
  assert.equal(d.formatAccounting(-500, 'USD', 'en-US'), '($5.00)');
  assert.equal(d.formatAccounting(500, 'USD', 'en-US'), '$5.00');
  assert.ok(d.spokenMoney(-500, 'USD').startsWith('minus '));
  assert.ok(!d.spokenMoney(500, 'USD').includes('minus'));
});

test('rates parse to basis points and over 100 percent is rejected', () => {
  assert.equal(d.parseRatePercent('20'), 2000);
  assert.equal(d.parseRatePercent('8.25'), 825);
  assert.equal(d.parseRatePercent('0'), 0);
  assert.equal(d.parseRatePercent('100'), 10000);
  assert.equal(d.parseRatePercent('7,5', ','), 750);
  assert.throws(() => d.parseRatePercent('100.01'), RangeError);
  assert.throws(() => d.parseRatePercent('101'), RangeError);
  assert.throws(() => d.parseRatePercent(''), RangeError);
  assert.throws(() => d.parseRatePercent('-1'), RangeError);
  assert.equal(d.formatRatePercent(2000), '20');
  assert.equal(d.formatRatePercent(825), '8.25');
  assert.equal(d.formatRatePercent(750, ','), '7,5');
  assert.equal(d.formatRateDisplay(2000), '20.00 %');
  assert.equal(d.formatRateDisplay(825, ','), '8,25 %');
});

test('keypad presses build canonical text', () => {
  const press = (keys) => keys.reduce((t, k) => d.pressKey(t, k), '');
  assert.equal(press(['1', '2', '.', '5']), '12.5');
  assert.equal(press(['.', '5']), '0.5');
  assert.equal(press(['0', '0', '7']), '7');
  assert.equal(press(['1', '.', '2', '3', '4']), '1.23');
  assert.equal(press(['1', '.', '.', '2']), '1.2');
  assert.equal(press(['1', '2', 'back', 'back', 'back']), '');
  assert.equal(press(['1', '2', '3', '4', '5', '6', '7', '8', '9', '1']), '123456789');
  assert.equal(d.keypadDisplay('', '.'), '0');
  assert.equal(d.keypadDisplay('12.5', ','), '12,5');
  assert.equal(d.amountToKeypadText(12345), '123.45');
  assert.equal(d.amountToKeypadText(12300), '123');
  assert.equal(d.amountToKeypadText(1250), '12.5');
  assert.equal(d.parseMoney(d.amountToKeypadText(12345)), 12345);
});
