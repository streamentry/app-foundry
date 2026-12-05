import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deviceDecimalSeparator, normalizeDecimalInput } from '../src/domain/decimalInput.ts';
import { formatTenths, parseTenths } from '../src/domain/model.ts';

test('normalize with "." is the identity', () => {
  for (const t of ['', '  ', '12.5', '1,250', '125,50', '-18,5', '1,2,3']) assert.equal(normalizeDecimalInput(t, '.'), t);
});

test('normalize with "," rewrites comma decimals and dot groups', () => {
  assert.equal(normalizeDecimalInput('125,50', ','), '125.50');
  assert.equal(normalizeDecimalInput('1.250', ','), '1250');
  assert.equal(normalizeDecimalInput('1.250,5', ','), '1250.5');
  assert.equal(normalizeDecimalInput('-18,5', ','), '-18.5');
  assert.equal(normalizeDecimalInput(' 12,5 ', ','), ' 12.5 ');
  assert.equal(normalizeDecimalInput('12.5', ','), '12.5');
});

test('normalize with "," leaves other text unchanged', () => {
  for (const t of ['', '  ', '1,2,3', '12.50,5', '1.25', 'abc', '1.2345']) assert.equal(normalizeDecimalInput(t, ','), t);
});

test('deviceDecimalSeparator returns . or ,', () => {
  assert.ok(['.', ','].includes(deviceDecimalSeparator()));
});

test('parseTenths: "12,5" with "," equals "12.5" with "."', () => {
  assert.equal(parseTenths('12,5', ','), parseTenths('12.5', '.'));
  assert.equal(parseTenths('12,5', ','), 125);
  assert.equal(parseTenths('1.250', ','), parseTenths('1250', '.'));
});

test('parseTenths: "." behaviour unchanged', () => {
  assert.equal(parseTenths('12.5'), 125);
  assert.equal(parseTenths('  '), null);
  assert.equal(parseTenths('12,5'), 125);
  assert.throws(() => parseTenths('1,2,3'), RangeError);
  assert.throws(() => parseTenths('12.55'), RangeError);
});

test('parseTenths with "," still rejects invalid text', () => {
  assert.throws(() => parseTenths('1,2,3', ','), RangeError);
  assert.throws(() => parseTenths('12,55', ','), RangeError);
  assert.equal(parseTenths('', ','), null);
});

test('edit-box round trip with ","', () => {
  for (const t of [0, 5, 125, 9999, 12000 - 2001]) {
    const text = formatTenths(t, ',');
    assert.ok(text.includes(','));
    assert.equal(parseTenths(text, ','), t);
  }
  assert.equal(formatTenths(125), '12.5');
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

import { localizeNumberText } from '../src/domain/decimalInput.ts';

test('localizeNumberText swaps separators between digits only for comma devices', () => {
  assert.equal(localizeNumberText('e.g. 250,000.00', ','), 'e.g. 250.000,00');
  assert.equal(localizeNumberText('e.g. 14.2', ','), 'e.g. 14,2');
  assert.equal(localizeNumberText('e.g. 14.2', '.'), 'e.g. 14.2');
});
