import test from 'node:test';
import assert from 'node:assert/strict';
import { compareMonths, compareText } from '../src/compare.ts';
import { currencyOf, makeExpense } from '../src/domain.ts';

const usd = currencyOf('USD'), jpy = currencyOf('JPY');
const ex = (id, day, minor, category = 'food', note = '') => makeExpense(id, day, minor, category, note);

test('no comparison when last month is empty or the month is in the future', () => {
  const dec = [ex('c1', '2026-12-03', 1500)];
  assert.equal(compareMonths(dec, '2026-12', '2026-12-16'), null);
  assert.equal(compareMonths([], '2026-12', '2026-12-16'), null);
  assert.equal(compareMonths(dec, '2027-01', '2026-12-16'), null);
});

test('the current month is compared only through today, against the same days of last month', () => {
  const list = [
    ex('o1', '2026-11-05', 1000), ex('o2', '2026-11-20', 500), ex('o3', '2026-11-30', 2000),
    ex('c1', '2026-12-03', 1500), ex('c2', '2026-12-10', 700), ex('c3', '2026-12-16', 300), ex('c4', '2026-12-20', 9999),
  ];
  assert.deepEqual(compareMonths(list, '2026-12', '2026-12-16'), {
    previousMonth: '2026-11', previous: 1000, current: 2500, delta: 1500, direction: 'more', throughDay: 16,
  });
});

test('a 31st compares against a 30-day month clamped to 30, but reports day 31', () => {
  const list = [ex('n1', '2026-11-30', 1000), ex('d1', '2026-12-31', 500)];
  assert.deepEqual(compareMonths(list, '2026-12', '2026-12-31'), {
    previousMonth: '2026-11', previous: 1000, current: 500, delta: -500, direction: 'less', throughDay: 31,
  });
});

test('a past month compares whole months with no day cut-off', () => {
  const list = [ex('p1', '2026-10-05', 1000), ex('n1', '2026-11-01', 4000), ex('n2', '2026-11-30', 1000)];
  assert.deepEqual(compareMonths(list, '2026-11', '2026-12-16'), {
    previousMonth: '2026-10', previous: 1000, current: 5000, delta: 4000, direction: 'more', throughDay: null,
  });
});

test('January compares with the previous December across the year boundary', () => {
  const list = [ex('d1', '2026-12-03', 300), ex('d2', '2026-12-25', 800), ex('j1', '2027-01-02', 200)];
  assert.deepEqual(compareMonths(list, '2027-01', '2027-01-05'), {
    previousMonth: '2026-12', previous: 300, current: 200, delta: -100, direction: 'less', throughDay: 5,
  });
});

test('equal spending is reported as the same', () => {
  const list = [ex('n1', '2026-11-05', 800), ex('d1', '2026-12-05', 800)];
  const c = compareMonths(list, '2026-12', '2026-12-05');
  assert.equal(c?.direction, 'same');
  assert.equal(compareText(c, usd), 'Same as November by day 5');
});

test('text names the previous month and states the gap in money', () => {
  const base = { previousMonth: '2026-11', previous: 0, current: 0, throughDay: null };
  assert.equal(compareText({ ...base, delta: 4210, direction: 'more' }, usd), '$42.10 more than November');
  assert.equal(compareText({ ...base, delta: -4210, direction: 'less' }, usd), '$42.10 less than November');
  assert.equal(compareText({ ...base, delta: 0, direction: 'same' }, usd), 'Same as November');
  assert.equal(compareText({ ...base, delta: 4210, direction: 'more', throughDay: 16 }, usd), '$42.10 more than November by day 16');
});

test('zero-decimal currencies format without cents', () => {
  const base = { previousMonth: '2026-11', previous: 0, current: 0, throughDay: 9 };
  assert.equal(compareText({ ...base, delta: 1500, direction: 'more' }, jpy), '¥1,500 more than November by day 9');
  assert.equal(compareText({ ...base, delta: -1234567, direction: 'less' }, jpy), '¥1,234,567 less than November by day 9');
});
