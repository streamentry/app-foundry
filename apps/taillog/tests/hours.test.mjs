import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatTenths, MAX_TENTHS, parseTenths, tenthsInput } from '../src/domain/index.ts';

test('parseTenths stores exact integer tenths', () => {
  assert.equal(parseTenths('12'), 120);
  assert.equal(parseTenths('12.5'), 125);
  assert.equal(parseTenths('1,234.5'), 12345);
  assert.equal(parseTenths('0.1'), 1);
  assert.equal(parseTenths('0'), 0);
  assert.equal(parseTenths('  50  '), 500);
  assert.equal(parseTenths('999999.9'), MAX_TENTHS);
  assert.equal(parseTenths(''), null);
  assert.equal(parseTenths('   '), null);
});

test('parseTenths never goes through floating point', () => {
  assert.equal(parseTenths('0.3'), 3);
  assert.equal(parseTenths('1.1'), 11);
  assert.equal(parseTenths('4.35'.slice(0, 3)), 43);
});

test('parseTenths rejects malformed hours', () => {
  for (const bad of ['-1', '1e3', '12.55', '1,23.4', '.5', '12.', 'abc', '1 000', '1000000', '12,5', '+5']) {
    assert.throws(() => parseTenths(bad), RangeError, bad);
  }
});

test('formatTenths keeps one decimal and separators', () => {
  assert.equal(formatTenths(12345), '1,234.5');
  assert.equal(formatTenths(5), '0.5');
  assert.equal(formatTenths(0), '0.0');
  assert.equal(formatTenths(500), '50.0');
  assert.equal(formatTenths(-25), '-2.5');
  assert.equal(formatTenths(MAX_TENTHS), '999,999.9');
  assert.equal(tenthsInput(12345), '1234.5');
  assert.equal(tenthsInput(0), '0.0');
  assert.equal(parseTenths(tenthsInput(98765)), 98765);
});
