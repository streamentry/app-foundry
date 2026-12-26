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

test('repeatValues copies the reusable fields and dates the copy today', () => {
  const source = entry({ kind: 'expense', description: 'Printer ink', categoryId: 'cat-supplies', amountMinor: 4550, taxBps: 825, taxMode: 'excludes', method: 'Card', date: '2026-10-30' });
  const got = d.repeatValues(source, rates, categories, '2026-12-26');
  assert.deepEqual(got, {
    kind: 'expense', description: 'Printer ink', amountMinor: 4550, categoryId: 'cat-supplies', taxBps: 825, taxMode: 'excludes', method: 'Card', date: '2026-12-26',
  });
});

test('repeatValues never copies the note, status, void record or adjustment link', () => {
  const source = entry({ note: 'Private', status: 'void', voided: { on: '2026-10-10', reason: 'Duplicate' }, adjustsId: 'e0' });
  const got = d.repeatValues(source, rates, categories, '2026-12-26');
  assert.deepEqual(Object.keys(got).sort(), ['amountMinor', 'categoryId', 'date', 'description', 'kind', 'method', 'taxBps', 'taxMode']);
});

test('repeatValues does not change the source entry', () => {
  const source = entry({ date: '2026-10-05', note: 'Keep' });
  const before = JSON.stringify(source);
  d.repeatValues(source, rates, categories, '2026-12-26');
  assert.equal(JSON.stringify(source), before);
});

test('repeatValues gives a null category when the category was deleted', () => {
  assert.equal(d.repeatValues(entry({ categoryId: 'cat-gone' }), rates, categories, '2026-12-26').categoryId, null);
});

test('repeatValues falls back to no tax and includes when the rate is no longer saved', () => {
  const got = d.repeatValues(entry({ taxBps: 1500, taxMode: 'excludes' }), rates, categories, '2026-12-26');
  assert.equal(got.taxBps, 0);
  assert.equal(got.taxMode, 'includes');
});

test('repeatValues keeps a zero rate with its tax mode', () => {
  const got = d.repeatValues(entry({ taxBps: 0, taxMode: 'excludes' }), rates, categories, '2026-12-26');
  assert.equal(got.taxBps, 0);
  assert.equal(got.taxMode, 'excludes');
});

test('repeatValues works from a void source', () => {
  const voided = entry({ status: 'void', voided: { on: '2026-10-10', reason: 'Duplicate' }, description: 'Old sale', amountMinor: 8000 });
  const got = d.repeatValues(voided, rates, categories, '2026-12-26');
  assert.equal(got.description, 'Old sale');
  assert.equal(got.amountMinor, 8000);
  assert.equal(got.date, '2026-12-26');
});
