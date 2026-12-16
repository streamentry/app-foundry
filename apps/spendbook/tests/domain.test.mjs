import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENCIES, amountText, breakdown, budgetOf, csvCell, currencyOf, dailyAverage, daysInMonth, formatMinor, formatMoney, groupByDay,
  inMonth, makeExpense, monthLabel, parseAmount, parseExpenses, parseSettings, shiftMonth, toCsv, total,
} from '../src/domain.ts';

const usd = currencyOf('USD'), jpy = currencyOf('JPY');
const ex = (id, day, minor, category = 'food', note = '') => makeExpense(id, day, minor, category, note);

test('amounts parse strictly to minor units, never through floating point', () => {
  assert.equal(parseAmount('12.50', usd), 1250);
  assert.equal(parseAmount('12', usd), 1200);
  assert.equal(parseAmount('0.07', usd), 7);
  assert.equal(parseAmount('.5', usd), 50);
  assert.equal(parseAmount(' 1,234.5 ', usd), 123450, 'comma is read as a decimal point only when no dot is typed');
  assert.equal(parseAmount('19.99', usd), 1999);
  assert.equal(parseAmount('1.005', usd), null, 'too many decimals is rejected, not rounded');
  for (const bad of ['', 'abc', '-5', '0', '0.00', '1e3', '12.', '1.2.3', '99999999999']) assert.equal(parseAmount(bad, usd), null, bad);
  assert.equal(parseAmount('1500', jpy), 1500);
  assert.equal(parseAmount('1500.5', jpy), null);
  assert.equal(parseAmount('1,500', jpy), 1500, 'grouping commas are dropped for zero-decimal currencies');
});

test('money formats with grouping and the right decimals', () => {
  assert.equal(formatMinor(123456, usd), '1,234.56'); assert.equal(formatMinor(5, usd), '0.05'); assert.equal(formatMinor(100000000, usd), '1,000,000.00');
  assert.equal(formatMoney(2500, usd), '$25.00'); assert.equal(formatMoney(1234567, jpy), '¥1,234,567'); assert.equal(formatMinor(-250, usd), '-2.50');
  assert.equal(amountText(1250, usd), '12.50'); assert.equal(amountText(1500, jpy), '1500');
  for (const c of CURRENCIES) assert.equal(parseAmount(amountText(98765, c), c), 98765, c.code);
});

test('an expense is validated and tidied', () => {
  assert.equal(ex('a', '2026-12-14', 450, 'food', '  coffee   beans ').note, 'coffee beans');
  assert.throws(() => makeExpense('a', 'x', 5, 'food', ''), RangeError);
  assert.throws(() => makeExpense('a', '2026-12-14', 0, 'food', ''), RangeError);
  assert.throws(() => makeExpense('a', '2026-12-14', 1.5, 'food', ''), RangeError);
  assert.throws(() => makeExpense('a', '2026-12-14', 5, 'nope', ''), RangeError);
  assert.throws(() => makeExpense('a', '2026-12-14', 5, 'food', 'x'.repeat(81)), RangeError);
});

test('months shift across year boundaries and know their length', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01'); assert.equal(shiftMonth('2026-01', -1), '2025-12'); assert.equal(shiftMonth('2026-03', -15), '2024-12');
  assert.equal(monthLabel('2026-12'), 'December 2026');
  assert.equal(daysInMonth('2026-02'), 28); assert.equal(daysInMonth('2028-02'), 29); assert.equal(daysInMonth('2026-12'), 31);
});

const list = [
  ex('1', '2026-12-01', 1200, 'food'), ex('2', '2026-12-01', 3000, 'bills'), ex('3', '2026-12-10', 800, 'food'),
  ex('4', '2026-12-14', 4500, 'fun'), ex('5', '2026-11-30', 999, 'food'),
];

test('monthly totals, breakdown and day groups', () => {
  assert.equal(inMonth(list, '2026-12').length, 4); assert.equal(total(inMonth(list, '2026-12')), 9500);
  const b = breakdown(list, '2026-12');
  assert.deepEqual(b.map((s) => [s.category, s.minor]), [['fun', 4500], ['bills', 3000], ['food', 2000]]);
  assert.ok(Math.abs(b.reduce((s, x) => s + x.share, 0) - 1) < 1e-9);
  assert.deepEqual(breakdown(list, '2026-01'), []);
  const g = groupByDay(list, '2026-12');
  assert.deepEqual(g.map((d) => [d.day, d.minor, d.items.length]), [['2026-12-14', 4500, 1], ['2026-12-10', 800, 1], ['2026-12-01', 4200, 2]]);
  assert.equal(g[2].items[0].id, '2', 'newest entry first within a day');
});

test('budget states and daily average', () => {
  assert.equal(budgetOf(500, 0).state, 'none');
  assert.equal(budgetOf(5000, 10000).state, 'ok'); assert.equal(budgetOf(8500, 10000).state, 'near'); assert.equal(budgetOf(10000, 10000).state, 'near');
  const over = budgetOf(10050, 10000);
  assert.equal(over.state, 'over'); assert.equal(over.left, -50);
  assert.equal(dailyAverage(9500, '2026-12', '2026-12-14'), 679); assert.equal(dailyAverage(9500, '2026-11', '2026-12-14'), 317);
  assert.equal(dailyAverage(9500, '2027-01', '2026-12-14'), 9500);
});

test('CSV escapes quotes and commas and blocks spreadsheet formulas', () => {
  assert.equal(csvCell('plain'), 'plain'); assert.equal(csvCell('a,b'), '"a,b"'); assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  for (const f of ['=SUM(A1)', '+1', '-1', '@cmd']) assert.ok(csvCell(f).startsWith("'"), f);
  const csv = toCsv([ex('1', '2026-12-02', 1250, 'food', '=HYPERLINK("x")'), ex('2', '2026-12-01', 5, 'bills', 'a,b')], usd);
  assert.equal(csv.split('\n')[0], 'date,category,amount,currency,note');
  assert.equal(csv.split('\n')[1], '2026-12-01,Bills,0.05,USD,"a,b"');
  assert.equal(csv.split('\n')[2], `2026-12-02,Food,12.50,USD,"'=HYPERLINK(""x"")"`);
});

test('saved data is validated; settings fall back safely', () => {
  const ok = ex('1', '2026-12-14', 500);
  assert.deepEqual(parseExpenses([ok, ok, { ...ok, id: '2', minor: -5 }, { ...ok, id: '3', category: 'x' }, { ...ok, id: '4', day: 'bad' }, null, { ...ok, id: '5', note: 7 }]).map((e) => e.id), ['1']);
  assert.deepEqual(parseExpenses('x'), []);
  assert.deepEqual(parseSettings(null), { currency: 'USD', budget: 0 });
  assert.deepEqual(parseSettings({ currency: 'JPY', budget: 50000 }), { currency: 'JPY', budget: 50000 });
  assert.deepEqual(parseSettings({ currency: 'XXX', budget: -4 }), { currency: 'USD', budget: 0 });
});
