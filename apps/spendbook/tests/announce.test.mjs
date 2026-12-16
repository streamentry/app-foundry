import test from 'node:test';
import assert from 'node:assert/strict';
import { currencyOf, makeExpense } from '../src/domain.ts';
import { deletedMessage, savedMessage } from '../src/announce.ts';

const usd = currencyOf('USD'), jpy = currencyOf('JPY');
const TODAY = '2026-12-16';
const ex = (day, minor, category = 'food', note = '') => makeExpense('x', day, minor, category, note);

test('saved message names the category, amount and day', () => {
  assert.equal(savedMessage(ex(TODAY, 1250), usd, TODAY, false), 'Saved: Food, $12.50, today');
  assert.equal(savedMessage(ex('2026-12-15', 1250), usd, TODAY, false), 'Saved: Food, $12.50, yesterday');
});

test('a note is read after the category', () => {
  assert.equal(savedMessage(ex(TODAY, 1250, 'food', 'Lunch'), usd, TODAY, false), 'Saved: Food, Lunch, $12.50, today');
});

test('edited expenses are announced as updated, in zero-decimal currencies too', () => {
  assert.equal(savedMessage(ex(TODAY, 150000, 'bills'), jpy, TODAY, true), 'Updated: Bills, ¥150,000, today');
});

test('other days keep the date label and include the day number', () => {
  const msg = savedMessage(ex('2026-12-14', 1500, 'bills'), jpy, TODAY, true);
  assert.ok(msg.startsWith('Updated: Bills, ¥1,500, '), msg);
  assert.ok(/\b14\b/.test(msg), msg);
  assert.ok(!/today|yesterday/.test(msg), msg);
});

test('deleted message is singular for one and counted otherwise', () => {
  assert.equal(deletedMessage(1), 'Expense deleted');
  assert.equal(deletedMessage(3), '3 expenses deleted');
});
