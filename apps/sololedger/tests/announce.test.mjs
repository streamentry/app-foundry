import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { entry } from './fixtures.mjs';

const USD = 'USD';

test('a new income entry says saved, the gross and the tax', () => {
  const expected = `Income saved, ${d.spokenMoney(12000, USD)}, tax ${d.spokenMoney(2000, USD)}.`;
  assert.equal(d.savedAnnouncement(entry(), 'new', USD), expected);
});

test('an expense starts with Expense saved', () => {
  const text = d.savedAnnouncement(entry({ kind: 'expense' }), 'new', USD);
  assert.ok(text.startsWith('Expense saved'), text);
  assert.ok(text.includes(', tax '), text);
});

test('zero tax has no tax phrase', () => {
  const text = d.savedAnnouncement(entry({ taxBps: 0 }), 'new', USD);
  assert.equal(text, `Income saved, ${d.spokenMoney(12000, USD)}.`);
  assert.equal(text.includes(', tax'), false);
});

test('an edit says updated, not saved', () => {
  const expected = `Income updated, ${d.spokenMoney(12000, USD)}, tax ${d.spokenMoney(2000, USD)}.`;
  assert.equal(d.savedAnnouncement(entry(), 'edit', USD), expected);
});

test('an adjustment starts with Adjustment saved', () => {
  const text = d.savedAnnouncement(entry({ kind: 'expense' }), 'adjust', USD);
  assert.ok(text.startsWith('Adjustment saved, '), text);
  assert.equal(text.includes('Expense'), false);
});

test('an excluded-tax entry speaks the gross, not the net', () => {
  const text = d.savedAnnouncement(entry({ amountMinor: 10000, taxBps: 1000, taxMode: 'excludes' }), 'new', USD);
  assert.equal(text, `Income saved, ${d.spokenMoney(11000, USD)}, tax ${d.spokenMoney(1000, USD)}.`);
});
