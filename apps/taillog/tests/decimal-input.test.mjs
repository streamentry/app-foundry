import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deviceDecimalSeparator, normalizeDecimalInput, parseTenths, tenthsInput } from '../src/domain/index.ts';

test('sep "." returns text unchanged', () => {
  for (const t of ['', '  ', '125.50', '1,250', '1,2,3', '-18.5', ' 12,5 ']) assert.equal(normalizeDecimalInput(t, '.'), t);
});

test('sep "," rewrites comma decimals and dot groups', () => {
  assert.equal(normalizeDecimalInput('125,50', ','), '125.50');
  assert.equal(normalizeDecimalInput('1.250', ','), '1250');
  assert.equal(normalizeDecimalInput('1.250,5', ','), '1250.5');
  assert.equal(normalizeDecimalInput('1.234.567,8', ','), '1234567.8');
  assert.equal(normalizeDecimalInput('-18,5', ','), '-18.5');
  assert.equal(normalizeDecimalInput('  12,5 ', ','), '  12.5 ');
});

test('sep "," leaves other text unchanged', () => {
  for (const t of ['', '  ', '12.5', '1,2,3', '12.50,5', '1.25', 'abc', '12,5.5']) assert.equal(normalizeDecimalInput(t, ','), t);
});

test('parseTenths accepts comma decimals when the device separator is ","', () => {
  assert.equal(parseTenths('125,5', ','), parseTenths('125.5', '.'));
  assert.equal(parseTenths('1.250,5', ','), 12505);
  assert.equal(parseTenths('12.5', ','), 125);
  assert.equal(parseTenths('', ','), null);
  assert.throws(() => parseTenths('125,55', ','), RangeError);
  assert.throws(() => parseTenths('1,2,3', ','), RangeError);
});

test('parseTenths with "." is unchanged', () => {
  assert.equal(parseTenths('1,234.5'), 12345);
  assert.equal(parseTenths('1,234.5', '.'), 12345);
  assert.throws(() => parseTenths('125,5'), RangeError);
});

test('tenthsInput round-trips with the device separator', () => {
  for (const tenths of [0, 5, 125, 12345, 9_999_999]) {
    assert.equal(parseTenths(tenthsInput(tenths, ','), ','), tenths);
    assert.equal(parseTenths(tenthsInput(tenths)), tenths);
  }
  assert.equal(tenthsInput(12345, ','), '1234,5');
  assert.equal(tenthsInput(12345), '1234.5');
});

test('deviceDecimalSeparator returns "." or ","', () => {
  assert.ok(['.', ','].includes(deviceDecimalSeparator()));
});

import { deviceDecimalSeparator as hermesSafeSeparator } from '../src/domain/decimalInput.ts';

test('deviceDecimalSeparator works without Intl formatToParts (Hermes on iOS lacks it)', () => {
  const proto = Intl.NumberFormat.prototype;
  const saved = proto.formatToParts;
  try {
    proto.formatToParts = undefined;
    assert.ok(['.', ','].includes(hermesSafeSeparator()));
  } finally {
    proto.formatToParts = saved;
  }
});

test('formatTenths swaps grouping and decimal separators for comma display', async () => {
  const { formatTenths } = await import('../src/domain/index.ts');
  assert.equal(formatTenths(12345), '1,234.5');
  assert.equal(formatTenths(12345, ','), '1.234,5');
  assert.equal(formatTenths(185, ','), '18,5');
});

import { localizeNumberText } from '../src/domain/decimalInput.ts';

test('localizeNumberText swaps separators between digits only for comma devices', () => {
  assert.equal(localizeNumberText('e.g. 250,000.00', ','), 'e.g. 250.000,00');
  assert.equal(localizeNumberText('e.g. 14.2', ','), 'e.g. 14,2');
  assert.equal(localizeNumberText('e.g. 14.2', '.'), 'e.g. 14.2');
});
