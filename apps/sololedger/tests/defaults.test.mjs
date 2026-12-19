import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { categories, entry, rates } from './fixtures.mjs';

test('no entries of the kind gives no defaults', () => {
  assert.equal(d.entryDefaults([], 'income', rates, categories), null);
  assert.equal(d.entryDefaults([entry({ kind: 'expense' })], 'income', rates, categories), null);
});

test('void entries are ignored', () => {
  const voided = entry({ status: 'void', voided: { on: '2026-10-10', reason: 'Duplicate' }, taxBps: 825 });
  assert.equal(d.entryDefaults([voided], 'income', rates, categories), null);
  const active = entry({ id: 'e2', number: 2, date: '2026-09-01', taxBps: 2000 });
  assert.equal(d.entryDefaults([voided, active], 'income', rates, categories).taxBps, 2000);
});

test('picks the newest active entry by date', () => {
  const older = entry({ id: 'a', number: 9, date: '2026-09-30', taxBps: 2000, method: 'Cash' });
  const newer = entry({ id: 'b', number: 1, date: '2026-10-02', taxBps: 825, method: 'Card' });
  const got = d.entryDefaults([newer, older], 'income', rates, categories);
  assert.equal(got.taxBps, 825);
  assert.equal(got.method, 'Card');
});

test('same date picks the higher number', () => {
  const low = entry({ id: 'a', number: 3, date: '2026-10-05', method: 'Cash' });
  const high = entry({ id: 'b', number: 7, date: '2026-10-05', method: 'Transfer' });
  assert.equal(d.entryDefaults([high, low], 'income', rates, categories).method, 'Transfer');
  assert.equal(d.entryDefaults([low, high], 'income', rates, categories).method, 'Transfer');
});

test('income and expense defaults are kept separate', () => {
  const income = entry({ id: 'i', number: 1, date: '2026-10-01', taxBps: 2000, method: 'Cash' });
  const expense = entry({ id: 'x', number: 2, date: '2026-10-09', kind: 'expense', categoryId: 'cat-supplies', taxBps: 0, taxMode: 'excludes', method: 'Card' });
  const got = d.entryDefaults([income, expense], 'income', rates, categories);
  assert.deepEqual(got, { categoryId: 'cat-sales', taxBps: 2000, taxMode: 'includes', method: 'Cash' });
  assert.equal(d.entryDefaults([income, expense], 'expense', rates, categories).method, 'Card');
});

test('a deleted category gives a null categoryId', () => {
  const source = entry({ categoryId: 'cat-gone' });
  assert.equal(d.entryDefaults([source], 'income', rates, categories).categoryId, null);
});

test('a tax rate that is no longer saved falls back to no tax and includes', () => {
  const source = entry({ taxBps: 1500, taxMode: 'excludes' });
  const got = d.entryDefaults([source], 'income', rates, categories);
  assert.equal(got.taxBps, 0);
  assert.equal(got.taxMode, 'includes');
});

test('zero tax keeps the source tax mode', () => {
  const source = entry({ taxBps: 0, taxMode: 'excludes' });
  const got = d.entryDefaults([source], 'income', rates, categories);
  assert.equal(got.taxBps, 0);
  assert.equal(got.taxMode, 'excludes');
});

test('a saved rate keeps the source tax mode', () => {
  const source = entry({ taxBps: 825, taxMode: 'excludes' });
  const got = d.entryDefaults([source], 'income', rates, categories);
  assert.equal(got.taxBps, 825);
  assert.equal(got.taxMode, 'excludes');
});

test('method is carried over', () => {
  assert.equal(d.entryDefaults([entry({ method: 'Bank transfer' })], 'income', rates, categories).method, 'Bank transfer');
});

test('only the reusable fields are returned', () => {
  const source = entry({ description: 'Big client', amountMinor: 99900, note: 'Private', date: '2026-10-30' });
  const got = d.entryDefaults([source], 'income', rates, categories);
  assert.deepEqual(Object.keys(got).sort(), ['categoryId', 'method', 'taxBps', 'taxMode']);
});
