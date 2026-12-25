import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bareMoney, isCoin, readMoney, rescale, sayMoney } from '../src/logic/money.ts';

const usd = { symbol: '$', places: 2 };
const read = (text, places = 2) => {
  const r = readMoney(text, places);
  return r.ok ? r.minor : r.why;
};

test('a charge is read into whole cents, exactly', () => {
  assert.equal(read('45'), 4500);
  assert.equal(read(' 45.5 '), 4550);
  assert.equal(read('45,50'), 4550);
  assert.equal(read('0.29'), 29);
  assert.equal(read('1.10'), 110);
  assert.equal(read('.5'), 50);
  assert.equal(read('1,234.50'), 123450);
  assert.equal(read('1.234,50'), 123450);
  for (let cents = 1; cents < 3000; cents += 7) assert.equal(read((cents / 100).toFixed(2)), cents);
});

test('what could mean two things is refused, not guessed', () => {
  assert.equal(read('1,234'), 'unclear');
  assert.equal(read('1.234'), 'unclear');
  assert.equal(read('12,34.50'), 'unclear');
  assert.equal(read('45.505'), 'unclear');
  assert.equal(read('4 5'), 'unclear');
  assert.equal(read('-45'), 'unclear');
  assert.equal(read('1e3'), 'unclear');
  assert.equal(read('$45'), 'unclear');
  assert.equal(read(''), 'empty');
  assert.equal(read('0'), 'zero');
  assert.equal(read('10000000'), 'too-much');
});

test('currencies without cents, and with three places', () => {
  assert.equal(read('4500', 0), 4500);
  assert.equal(read('4,500', 0), 4500);
  assert.equal(read('4.500', 0), 4500);
  assert.equal(read('45.5', 0), 'unclear');
  assert.equal(read('4.500', 3), 4500);
});

test('sums are written the same way everywhere', () => {
  assert.equal(sayMoney(123450, usd), '$1,234.50');
  assert.equal(sayMoney(5, usd), '$0.05');
  assert.equal(sayMoney(0, usd), '$0.00');
  assert.equal(sayMoney(123456789, { symbol: 'kr', places: 2 }), 'kr 1,234,567.89');
  assert.equal(sayMoney(4500, { symbol: '¥', places: 0 }), '¥4,500');
  assert.equal(sayMoney(4500, { symbol: '', places: 2 }), '45.00');
  assert.equal(bareMoney(123450, 2), '1234.50');
  assert.equal(bareMoney(4500, 0), '4500');
});

test('changing the number of places keeps the figure or refuses', () => {
  assert.equal(rescale(4500, 2, 0), 45);
  assert.equal(rescale(45, 0, 2), 4500);
  assert.equal(rescale(4550, 2, 0), null);
  assert.equal(rescale(999_999_999, 0, 3), null);
});

test('a currency mark is short and holds no digits', () => {
  for (const ok of ['$', 'kr', 'CHF', 'R$', '']) assert.ok(isCoin({ symbol: ok, places: 2 }), ok);
  for (const no of ['12', 'dollar', '-', '=', ' '])
    assert.equal(isCoin({ symbol: no, places: 2 }), false, no);
  assert.equal(isCoin({ symbol: '$', places: 1 }), false);
});
