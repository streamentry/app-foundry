import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assertDateKey, formatMinor, formatMinorForEdit, formatQuantity, formatRatePercent, formatCurrency, normalizeDecimalInput,
  parseBidFields, parseLineFields, parseMoney, parseQuantity, parseRatePercent, parseSelectionFields, plainMinor, previewLine, lineToFields,
} from '../src/domain/index.ts';

test('parseMoney is strict: no signs, at most two decimals', () => {
  assert.equal(parseMoney('125'), 12_500);
  assert.equal(parseMoney('1,250.50'), 125_050);
  assert.equal(parseMoney('0.05'), 5);
  assert.equal(parseMoney(''), null);
  for (const bad of ['-5', '1.234', 'abc', '1e3', '12,5.5.5', '$5']) assert.throws(() => parseMoney(bad), RangeError, bad);
  assert.throws(() => parseMoney('999999999.99'), /too large/);
});

test('comma-decimal devices accept 125,50 and 1.250,50', () => {
  assert.equal(parseMoney('125,50', ','), 12_550);
  assert.equal(parseMoney('1.250,50', ','), 125_050);
  assert.equal(normalizeDecimalInput('1.250', ','), '1250');
  assert.equal(parseQuantity('2,5', ','), 250);
  assert.equal(parseRatePercent('8,25', ','), 825);
  assert.equal(formatMinorForEdit(125_050, ','), '1250,50');
  assert.equal(formatQuantity(250, ','), '2,5');
});

test('quantity is in hundredths and must be positive', () => {
  assert.equal(parseQuantity('1.5'), 150);
  assert.equal(parseQuantity('0.25'), 25);
  assert.throws(() => parseQuantity('0'), /more than zero/);
  assert.throws(() => parseQuantity('1.234'), RangeError);
  assert.equal(formatQuantity(150), '1.5');
  assert.equal(formatQuantity(200), '2');
  assert.equal(formatQuantity(25), '0.25');
});

test('rates are basis points: 8.25 is 825 and 100 is the cap', () => {
  assert.equal(parseRatePercent('8.25'), 825);
  assert.equal(parseRatePercent(''), 0);
  assert.equal(parseRatePercent('100'), 10_000);
  assert.throws(() => parseRatePercent('100.01'), RangeError);
  assert.throws(() => parseRatePercent('-1'), RangeError);
  assert.equal(formatRatePercent(825), '8.25');
  assert.equal(formatRatePercent(1000), '10');
});

test('formatting keeps exactly two decimals', () => {
  assert.equal(formatMinor(123_456), '1,234.56');
  assert.equal(plainMinor(123_456), '1234.56');
  assert.match(formatCurrency(24_000, 'USD', 'en-US'), /^\$240\.00$/);
  assert.equal(formatCurrency(5, 'XXXX', 'en-US').includes('0.05'), true);
});

test('dates must be real calendar dates', () => {
  assert.equal(assertDateKey('2026-12-05'), '2026-12-05');
  assert.throws(() => assertDateKey('2026-02-30'), /does not exist/);
  assert.throws(() => assertDateKey('12/05/2026'), RangeError);
});

test('line fields: an allowance defaults to the line total and keeps an existing selection', () => {
  const fields = { id: 'x', description: 'Faucet', category: 'fixtures', qty: '2', unit: 'ea', cost: '149.99', isAllowance: true, allowance: '' };
  const l = parseLineFields(fields, { item: 'Brass', actualMinor: 1, selectedOn: '2026-12-05' });
  assert.equal(l.allowanceMinor, 29_998);
  assert.equal(l.selection.item, 'Brass');
  assert.equal(parseLineFields({ ...fields, allowance: '250' }, null).allowanceMinor, 25_000);
  const plain = parseLineFields({ ...fields, isAllowance: false }, { item: 'Brass', actualMinor: 1, selectedOn: '2026-12-05' });
  assert.equal(plain.allowanceMinor, null);
  assert.equal(plain.selection, null);
  assert.throws(() => parseLineFields({ ...fields, cost: '' }, null), /unit cost/);
  assert.throws(() => parseLineFields({ ...fields, qty: '0' }, null), RangeError);
});

test('previewLine shows the total only while valid, and fields round-trip', () => {
  const f = { id: 'x', description: 'Tape', category: 'other', qty: '1.5', unit: 'm', cost: '3.33', isAllowance: false, allowance: '' };
  assert.equal(previewLine(f), 500);
  assert.equal(previewLine({ ...f, cost: 'x' }), null);
  assert.equal(previewLine({ ...f, cost: '' }), null);
  const l = parseLineFields(f, null);
  assert.deepEqual(lineToFields(l), { ...f, cost: '3.33' });
});

test('bid fields: tax stays off unless switched on, and no defaults are invented', () => {
  const f = { title: 'Job', client: '', address: '', currency: ' usd ', markup: '', contingency: '', useTax: false, tax: '8', notes: '' };
  const b = parseBidFields(f, 'id1');
  assert.deepEqual([b.markupBps, b.contingencyBps, b.taxBps, b.currency], [0, 0, 0, 'USD']);
  assert.equal(parseBidFields({ ...f, useTax: true }, 'id1').taxBps, 800);
  assert.equal(parseBidFields({ ...f, markup: '12.5' }, 'id1').markupBps, 1250);
});

test('selection fields require the actual price', () => {
  assert.deepEqual(parseSelectionFields('Oak', '4,240.00', '2026-12-05'), { item: 'Oak', actualMinor: 424_000, selectedOn: '2026-12-05' });
  assert.throws(() => parseSelectionFields('Oak', '', '2026-12-05'), /actual price/);
});
