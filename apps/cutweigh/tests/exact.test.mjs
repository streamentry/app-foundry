import assert from 'node:assert/strict';
import { test } from 'node:test';
import { divide, gramsOf, shareOut } from '../src/domain/exact.ts';
import {
  press,
  readMoney,
  readWeight,
  writeMoney,
  writePercent,
  writeWeight,
} from '../src/domain/typed.ts';

const cents = { symbol: '$', decimals: 2 };
const yen = { symbol: '¥', decimals: 0 };

test('rounding is half up, and exact far beyond what a float holds', () => {
  assert.equal(divide(5n, 2n), 3);
  assert.equal(divide(-5n, 2n), -2);
  assert.equal(divide(-1n, 3n), 0);
  assert.ok(Object.is(divide(-1n, 3n), 0), 'never minus zero');
  assert.equal(divide(1n, 3n), 0);
  assert.equal(divide(2n, 3n), 1);
  assert.equal(divide(10n ** 30n + 5n, 10n ** 20n), 10_000_000_000);
  assert.throws(() => divide(1n, 0n));
});

test('a pound is 453.59237 g, rounded to the gram', () => {
  assert.equal(gramsOf(100n, 100n, 'lb'), 454);
  assert.equal(gramsOf(1000n, 100n, 'lb'), 4536);
  assert.equal(gramsOf(4250n, 1000n, 'kg'), 4250);
});

test('shares always add back up, whatever the weights are', () => {
  assert.deepEqual(shareOut(100, [1n, 1n, 1n]), [34, 33, 33]);
  assert.deepEqual(shareOut(5, [0n, 3n]), [0, 5]);
  let seed = 7;
  const next = (max) => (seed = (seed * 48271) % 2147483647) % max;
  for (let i = 0; i < 400; i += 1) {
    const weights = Array.from({ length: 1 + next(12) }, () => BigInt(1 + next(90_000)));
    const total = next(2_000_000);
    const parts = shareOut(total, weights);
    assert.equal(
      parts.reduce((a, b) => a + b, 0),
      total,
    );
    const sum = weights.reduce((a, b) => a + b, 0n);
    parts.forEach((p, k) => {
      const exact = (total * Number(weights[k])) / Number(sum);
      assert.ok(Math.abs(p - exact) < 1.000001, `${p} is not near ${exact}`);
    });
  }
});

test('weights as typed', () => {
  assert.equal(readWeight('4.25', 'kg'), 4250);
  assert.equal(readWeight('4,25', 'kg'), 4250);
  assert.equal(readWeight('.5', 'kg'), 500);
  assert.equal(readWeight('12.34', 'lb'), 5597);
  assert.equal(readWeight(' ', 'kg'), null);
  for (const bad of ['0', '0.000', '1.2345', '1,250.0', '-3', 'abc', '1e3', '.', '10000'])
    assert.equal(readWeight(bad, 'kg'), undefined, bad);
  assert.equal(readWeight('1.234', 'lb'), undefined, 'hundredths of a pound');
});

test('a weight in pounds reads the same after it was kept in grams', () => {
  for (let hundredths = 1; hundredths <= 60_000; hundredths += 7) {
    const typed = (hundredths / 100).toFixed(2);
    assert.equal(writeWeight(readWeight(typed, 'lb'), 'lb'), typed);
  }
  assert.equal(writeWeight(4250, 'kg'), '4.250');
  assert.equal(writeWeight(-300, 'kg'), '-0.300');
});

test('money as typed and written', () => {
  assert.equal(readMoney('196.8', cents), 19_680);
  assert.equal(readMoney('196,80', cents), 19_680);
  assert.equal(readMoney('0', cents), 0);
  assert.equal(readMoney('', cents), null);
  assert.equal(readMoney('250000', yen), 250_000);
  for (const bad of ['1.234', '1,250', '$5', '-1', '1 000', '99999999999'])
    assert.equal(readMoney(bad, cents), undefined, bad);
  assert.equal(readMoney('2.5', yen), undefined);
  assert.equal(writeMoney(19_680, cents), '$196.80');
  assert.equal(writeMoney(5, cents), '$0.05');
  assert.equal(writeMoney(-120, cents), '-$1.20');
  assert.equal(writeMoney(250_000, yen), '¥250000');
  assert.equal(writeMoney(100, { symbol: '', decimals: 2 }), '1.00');
  assert.equal(writeMoney(100, { symbol: 'CHF', decimals: 2 }), 'CHF 1.00');
  assert.deepEqual([853, -4, 0, -125].map(writePercent), ['85.3%', '-0.4%', '0.0%', '-12.5%']);
});

test('the pad takes one point, and no more places than fit', () => {
  const type = (keys, places = 3) => [...keys].reduce((t, k) => press(t, k, places), '');
  assert.equal(type('4.250'), '4.250');
  assert.equal(type('4.2501'), '4.250');
  assert.equal(type('4..2'), '4.2');
  assert.equal(type('.5'), '0.5');
  assert.equal(type('007'), '7');
  assert.equal(type('0.07'), '0.07');
  assert.equal(type('12.5', 0), '125');
  assert.equal(type('12<<<'), '');
  assert.equal(type('123456789012').length, 9);
});
