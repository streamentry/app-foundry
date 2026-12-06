import test from 'node:test';
import assert from 'node:assert/strict';
import { backupJson, makeBackup, parseEntryForm, trimTrailingPoint, MAX_BACKUP_ENTRIES } from '../src/domain/index.ts';

const categories = [{ id: 'cat-sales', name: 'Sales' }];
const form = (amountText) => ({ amountText, date: '2026-12-05', kind: 'income', description: 'Job', categoryId: 'cat-sales', taxBps: 0, taxMode: 'includes', method: '', note: '' });
const base = { id: 'e1', number: 1, adjustsId: null };

test('a trailing keypad point is ignored when saving', () => {
  assert.equal(trimTrailingPoint('5.'), '5');
  assert.equal(trimTrailingPoint('5.25'), '5.25');
  assert.equal(parseEntryForm(form('5.'), base, categories).amountMinor, 500);
  assert.throws(() => parseEntryForm(form('0.'), base, categories), /more than zero/);
});

const settings = { businessName: '', currency: 'USD', fiscalStartMonth: 1, setupDone: true };
const backupOf = (entries) => makeBackup({ settings, counters: { nextEntry: 2 }, rates: [], categories, entries, quarterEvents: [] }, new Date('2026-12-05T00:00:00Z'));

test('backup JSON is compact', () => {
  const json = backupJson(backupOf([]));
  assert.ok(!json.includes('\n'));
  assert.equal(JSON.parse(json).format, 'sololedger-backup');
});

test('backup export refuses ledgers restore would reject', () => {
  assert.throws(() => backupJson(backupOf(new Array(MAX_BACKUP_ENTRIES + 1).fill({}))), /Export CSV/);
});
