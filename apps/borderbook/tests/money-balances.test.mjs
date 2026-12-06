import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { fullData } from './fixtures.mjs';

test('amounts parse by the currency exponent', () => {
  assert.equal(d.parseAmount('1,250.50', 'USD'), 125050);
  assert.equal(d.parseAmount('1250', 'USD'), 125000);
  assert.equal(d.parseAmount('0.5', 'USD'), 50);
  assert.equal(d.parseAmount('1250', 'JPY'), 1250);
  assert.equal(d.parseAmount('1.234', 'KWD'), 1234);
  assert.equal(d.parseAmount('', 'USD'), null);
  assert.throws(() => d.parseAmount('12.5', 'JPY'), /whole/);
  assert.throws(() => d.parseAmount('1.234', 'USD'), /decimals/);
  assert.throws(() => d.parseAmount('-5', 'USD'));
  assert.throws(() => d.parseAmount('abc', 'USD'));
  assert.throws(() => d.parseAmount('99999999999999', 'USD'), /too large/);
});

test('comma-decimal input parses to the same minor units', () => {
  assert.equal(d.parseAmount('1.250,50', 'USD', ','), 125050);
  assert.equal(d.parseAmount('125,5', 'USD', ','), 12550);
  assert.equal(d.parseRateMicros('1,0842', ','), 1084200);
});

test('plain and edit text keep the currency decimals', () => {
  assert.equal(d.plainAmount(125050, 'USD'), '1250.50');
  assert.equal(d.plainAmount(5, 'USD'), '0.05');
  assert.equal(d.plainAmount(1234, 'JPY'), '1234');
  assert.equal(d.plainAmount(1234, 'KWD'), '1.234');
  assert.equal(d.amountForEdit(125050, 'USD', ','), '1250,50');
  assert.equal(d.currencyExponent('JPY'), 0);
  assert.equal(d.currencyExponent('USD'), 2);
  assert.equal(d.currencyExponent('KWD'), 3);
  assert.equal(d.formatAmount(125050, 'USD', 'en-US'), '$1,250.50');
});

test('rates parse strictly into micro-units and print without trailing zeros', () => {
  assert.equal(d.parseRateMicros('1.0842'), 1084200);
  assert.equal(d.parseRateMicros('150.5'), 150500000);
  assert.equal(d.parseRateMicros('0.000001'), 1);
  assert.throws(() => d.parseRateMicros('0'), /more than zero/);
  assert.throws(() => d.parseRateMicros('1.1234567'));
  assert.throws(() => d.parseRateMicros('-1'));
  assert.equal(d.formatRate(1084200), '1.0842');
  assert.equal(d.formatRate(2000000), '2');
  assert.equal(d.formatRate(500), '0.0005');
  assert.equal(d.formatRate(1084200, ','), '1,0842');
});

test('conversion is exact and rounds half-up once, aligning exponents', () => {
  assert.equal(d.convertMinor(1_234_567, 'EUR', 'USD', 1_084_200), 1_338_518);
  assert.equal(d.convertMinor(5, 'EUR', 'USD', 500_000), 3);
  assert.equal(d.convertMinor(1, 'EUR', 'USD', 499_999), 0);
  assert.equal(d.convertMinor(1000, 'JPY', 'USD', 6_700), 670);
  assert.equal(d.convertMinor(12_345, 'USD', 'JPY', 150_500_000), 18_579);
  assert.equal(d.convertMinor(1234, 'KWD', 'USD', 3_250_000), 401);
  assert.equal(d.convertMinor(777, 'USD', 'USD', 5), 777);
  assert.throws(() => d.convertMinor(-1, 'EUR', 'USD', 1_000_000));
  assert.throws(() => d.convertMinor(1, 'EUR', 'USD', 0));
});

test('year high-water is the largest balance entered in that calendar year', () => {
  const { entries } = fullData();
  const more = [...entries, { id: 'e9', accountId: 'a1', date: '2025-12-31', balanceMinor: 900_000 }, { id: 'e8', accountId: 'a1', date: '2026-04-05', balanceMinor: 250_000 }];
  assert.deepEqual(d.highWater(more, 'a1', 2026), { balanceMinor: 250_000, date: '2026-03-03' });
  assert.deepEqual(d.highWater(more, 'a1', 2025), { balanceMinor: 900_000, date: '2025-12-31' });
  assert.equal(d.highWater(more, 'a1', 2024), null);
  assert.equal(d.highWater(more, 'zz', 2026), null);
});

test('aggregate high-water converts, sums and compares with the threshold', () => {
  const x = fullData();
  const y = d.yearBalances(x.accounts, x.entries, x.rates, 'USD', 1_000_000, 2026);
  assert.equal(y.rows[0].convertedMinor, 250_000);
  assert.equal(y.rows[1].convertedMinor, 1_338_518);
  assert.equal(y.totalMinor, 1_588_518);
  assert.equal(y.complete, true);
  assert.equal(y.side, 'ABOVE');
  assert.equal(y.differenceMinor, 588_518);
  const below = d.yearBalances(x.accounts, x.entries, x.rates, 'USD', 2_000_000, 2026);
  assert.equal(below.side, 'BELOW');
  assert.equal(below.differenceMinor, 411_482);
  assert.equal(d.yearBalances(x.accounts, x.entries, x.rates, 'USD', 1_588_518, 2026).side, 'EQUAL');
  assert.equal(d.yearBalances(x.accounts, x.entries, x.rates, 'USD', null, 2026).side, null);
});

test('a missing rate withholds the comparison and names the currency', () => {
  const x = fullData();
  const y = d.yearBalances(x.accounts, x.entries, [], 'USD', 1_000_000, 2026);
  assert.equal(y.complete, false);
  assert.deepEqual(y.missingCurrencies, ['EUR']);
  assert.equal(y.rows[1].convertedMinor, null);
  assert.equal(y.side, null);
  assert.equal(y.differenceMinor, null);
  assert.equal(y.totalMinor, 250_000);
  const empty = d.yearBalances(x.accounts, x.entries, [], 'USD', 1, 2030);
  assert.equal(empty.complete, true);
  assert.equal(empty.totalMinor, 0);
});

test('a rate for another year is not used', () => {
  const x = fullData();
  const y = d.yearBalances(x.accounts, x.entries, [{ year: 2025, currency: 'EUR', rateMicros: 1_100_000 }], 'USD', null, 2026);
  assert.equal(y.complete, false);
  assert.equal(d.findRate(x.rates, 2026, 'EUR').rateMicros, 1_084_200);
  assert.equal(d.findRate(x.rates, 2025, 'EUR'), undefined);
});
