import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_DIGITS, displayEntry, entryFromNumber, entryValue, isEntry, press } from '../src/entry.ts';

const type = (keys, start = '0') => keys.reduce((e, k) => press(e, k), start);

test('typing builds a canonical entry', () => {
  assert.equal(type(['1', '2', 'decimal', '5']), '12.5');
  assert.equal(type(['0', '0', '7']), '7');
  assert.equal(type(['decimal', '5']), '0.5');
  assert.equal(type(['1', 'decimal', 'decimal', '2']), '1.2');
  assert.equal(type(['00']), '0');
  assert.equal(type(['5', '00']), '500');
  assert.equal(type(['0', 'decimal', '00']), '0.00');
});

test('back, clear and sign', () => {
  assert.equal(press('12.5', 'back'), '12.');
  assert.equal(press('7', 'back'), '0');
  assert.equal(press('-7', 'back'), '0');
  assert.equal(press('-12', 'back'), '-1');
  assert.equal(press('123', 'clear'), '0');
  assert.equal(press('4', 'sign'), '-4');
  assert.equal(press('-4', 'sign'), '4');
  assert.equal(press('0', 'sign'), '0');
  assert.equal(type(['sign', '5'], '-3'), '35');
});

test('the digit limit holds for digits, 00 and the decimal mark', () => {
  const full = '9'.repeat(MAX_DIGITS);
  assert.equal(press(full, '1'), full);
  assert.equal(press(full, '00'), full);
  assert.equal(press(full, 'decimal'), full);
  assert.equal(press('9'.repeat(MAX_DIGITS - 1), '00').length, MAX_DIGITS);
});

test('entries are validated', () => {
  for (const ok of ['0', '12', '-3.5', '0.', '0.00', '1.25']) assert.ok(isEntry(ok), ok);
  for (const bad of ['', '01', '1.2.3', '--1', '1e5', ' 1', 12, null, '9'.repeat(MAX_DIGITS + 1), 'NaN']) assert.ok(!isEntry(bad), String(bad));
  assert.equal(entryValue('12.'), 12);
  assert.equal(entryValue('-0.5'), -0.5);
});

test('display uses locale marks and keeps what was typed', () => {
  assert.equal(displayEntry('1234567.50', ',', '.'), '1.234.567,50');
  assert.equal(displayEntry('12.', '.', ','), '12.');
  assert.equal(displayEntry('-1234', '.', ','), '−1234');
  assert.equal(displayEntry('12345', '.', ''), '12345');
});

test('a result becomes a typed entry when sides swap', () => {
  assert.equal(entryFromNumber(473.176473, 6), '473.176');
  assert.equal(entryFromNumber(2.5399999999999996, 6), '2.54');
  assert.equal(entryFromNumber(-40, 6), '-40');
  assert.equal(entryFromNumber(1e15, 6), '0');
  assert.equal(entryFromNumber(1e-9, 6), '0');
  assert.equal(entryFromNumber(0.000123456, 10), '0.000123456');
  assert.equal(entryFromNumber(Number.POSITIVE_INFINITY, 6), '0');
  for (const n of [1 / 3, 123456789.123, 0.1 + 0.2]) assert.ok(isEntry(entryFromNumber(n, 10)), String(n));
});
