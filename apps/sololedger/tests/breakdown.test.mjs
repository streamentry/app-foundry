import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

const cats = [{ id: 'c-sales', name: 'Sales' }, { id: 'c-fees', name: 'Fees' }, { id: 'c-travel', name: 'Travel' }];
let n = 0;
const entry = (over) => ({
  id: `e${++n}`, number: n, date: '2026-05-10', kind: 'income', description: '', categoryId: 'c-sales', amountMinor: 1000,
  taxBps: 0, taxMode: 'excludes', method: '', note: '', status: 'active', voided: null, adjustsId: null, ...over,
});

// Q2 2026 (Apr to Jun): income 500 + 2000 (Sales), 3000 (Fees); expense 900 + 400 (Travel), 1200 (Fees, net of 10% tax); void 5000 left out.
// Q3 2026: income 9999 (Sales).
const entries = [
  entry({ date: '2026-04-01', amountMinor: 500 }),
  entry({ date: '2026-05-10', amountMinor: 2000 }),
  entry({ date: '2026-05-11', amountMinor: 3000, categoryId: 'c-fees' }),
  entry({ date: '2026-05-12', kind: 'expense', amountMinor: 900, categoryId: 'c-travel' }),
  entry({ date: '2026-06-02', kind: 'expense', amountMinor: 400, categoryId: 'c-travel' }),
  entry({ date: '2026-06-03', kind: 'expense', amountMinor: 1200, categoryId: 'c-fees', taxBps: 1000 }),
  entry({ date: '2026-06-30', kind: 'expense', amountMinor: 5000, categoryId: 'c-fees', status: 'void' }),
  entry({ date: '2026-07-01', amountMinor: 9999 }),
];

test('categories group by kind, income first, larger net first', () => {
  const rows = d.categoryTotals(entries, cats, '2026-04-01');
  assert.deepEqual(rows.map((r) => [r.kind, r.name, r.netMinor, r.count]), [
    ['income', 'Fees', 3000, 1],
    ['income', 'Sales', 2500, 2],
    ['expense', 'Travel', 1300, 2],
    ['expense', 'Fees', 1200, 1],
  ]);
});

test('ties in net are ordered by name', () => {
  const two = [{ id: 'a', name: 'Zed' }, { id: 'b', name: 'Abe' }];
  const tied = [entry({ categoryId: 'a', amountMinor: 700 }), entry({ categoryId: 'b', amountMinor: 700 })];
  assert.deepEqual(d.categoryTotals(tied, two, '2026-04-01').map((r) => r.name), ['Abe', 'Zed']);
});

test('void and out-of-quarter entries are left out', () => {
  const q2 = d.categoryTotals(entries, cats, '2026-04-01');
  assert.equal(q2.reduce((sum, r) => sum + r.count, 0), 6);
  assert.equal(q2.find((r) => r.kind === 'expense' && r.name === 'Fees').netMinor, 1200);
  const q3 = d.categoryTotals(entries, cats, '2026-07-01');
  assert.deepEqual(q3.map((r) => [r.name, r.netMinor]), [['Sales', 9999]]);
});

test('net excludes tax on tax-inclusive and tax-exclusive lines', () => {
  const inclusive = [entry({ kind: 'expense', categoryId: 'c-fees', amountMinor: 1100, taxBps: 1000, taxMode: 'includes', date: '2026-05-01' })];
  assert.equal(d.categoryTotals(inclusive, cats, '2026-04-01')[0].netMinor, 1000);
  // Tax-exclusive: the 1200 typed is the net, so the tax sits on top and is not counted here.
  assert.equal(d.categoryTotals(entries, cats, '2026-04-01').find((r) => r.name === 'Fees' && r.kind === 'expense').netMinor, 1200);
});

test('a deleted category shows as Uncategorised', () => {
  const orphan = [entry({ categoryId: 'c-gone', amountMinor: 1500 }), entry({ categoryId: 'c-sales', amountMinor: 100 })];
  const rows = d.categoryTotals(orphan, cats, '2026-04-01');
  assert.deepEqual(rows.map((r) => [r.name, r.netMinor]), [['Uncategorised', 1500], ['Sales', 100]]);
  assert.equal(rows[0].categoryId, '');
});

test('category totals add up to the quarter totals', () => {
  for (const start of ['2026-01-01', '2026-04-01', '2026-07-01']) {
    const rows = d.categoryTotals(entries, cats, start);
    const t = d.quarterTotals(entries, start);
    const sum = (kind) => rows.filter((r) => r.kind === kind).reduce((s, r) => s + r.netMinor, 0);
    assert.equal(sum('income'), t.incomeNetMinor, `income ${start}`);
    assert.equal(sum('expense'), t.expenseNetMinor, `expense ${start}`);
  }
});

test('calendar fiscal year gives four quarters from January', () => {
  const cells = d.yearCells(entries, '2026-05-10', 1);
  assert.deepEqual(cells.map((c) => [c.start, c.label]), [
    ['2026-01-01', 'Q1'], ['2026-04-01', 'Q2'], ['2026-07-01', 'Q3'], ['2026-10-01', 'Q4'],
  ]);
  // Q2: income 5500 - expenses 2500 = 3000. Q3: 9999.
  assert.deepEqual(cells.map((c) => c.profitMinor), [0, 3000, 9999, 0]);
  assert.deepEqual(cells.map((c) => c.activeCount), [0, 6, 1, 0]);
});

test('fiscal year starting in April gives its own four quarters', () => {
  const cells = d.yearCells(entries, '2026-07-01', 4);
  assert.deepEqual(cells.map((c) => c.start), ['2026-04-01', '2026-07-01', '2026-10-01', '2027-01-01']);
  assert.deepEqual(cells.map((c) => c.profitMinor), [3000, 9999, 0, 0]);
});

test('a date before the fiscal start month belongs to the fiscal year that began the year before', () => {
  const cells = d.yearCells([], '2026-02-14', 4);
  assert.deepEqual(cells.map((c) => c.start), ['2025-04-01', '2025-07-01', '2025-10-01', '2026-01-01']);
});
