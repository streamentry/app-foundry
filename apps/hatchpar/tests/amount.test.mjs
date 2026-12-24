import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_MILLI, amountText, clockText, parseAmount, parseCount, withUnit } from '../src/domain/amount.ts';

test('amounts are whole thousandths and read back as typed', () => {
  for (const [text, milli] of [['4', 4000], ['2.5', 2500], ['2,5', 2500], ['0.125', 125], ['0,125', 125], [' 12 ', 12000], ['.5', 500]]) assert.deepEqual(parseAmount(text, 'kg'), { ok: true, milli }, text);
  assert.equal(amountText(2500), '2.5');
  assert.equal(amountText(125), '0.125');
  assert.equal(amountText(12000), '12');
});
test('text with two readings, or none, is refused', () => {
  for (const text of ['1,250', '1.250', '12,000']) assert.equal(parseAmount(text, 'kg').why, 'separator', text);
  for (const text of ['', 'abc', '-1', '1e3', '1.2.3', '0.0001', String(MAX_MILLI)]) assert.equal(parseAmount(text, 'kg').ok, false, text);
});
test('things that are counted cannot be split', () => {
  for (const unit of ['portion', 'each', 'tray']) { assert.equal(parseAmount('2.5', unit).why, 'whole'); assert.equal(parseAmount('2', unit).milli, 2000); }
});
test('customers are a whole number above zero', () => {
  assert.equal(parseCount('180'), 180);
  for (const text of ['', '0', '1.5', '-3', 'x', '1000000']) assert.equal(parseCount(text), null, text);
});
test('units are plural only when they should be', () => {
  assert.equal(withUnit(1000, 'portion'), '1\u00a0portion');
  assert.equal(withUnit(2000, 'portion'), '2\u00a0portions');
  assert.equal(withUnit(2500, 'kg'), '2.5\u00a0kg');
});
test('clock text wraps after midnight', () => {
  assert.equal(clockText(810, true), '13:30');
  assert.equal(clockText(810, false), '1:30 pm');
  assert.equal(clockText(0, false), '12:00 am');
  assert.equal(clockText(1500, true), '01:00');
});
