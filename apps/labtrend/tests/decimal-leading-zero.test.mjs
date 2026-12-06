import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDecimalInput } from '../src/domain/decimalInput.ts';

test('comma locale: a leading-zero dot number is a dot decimal, not grouped thousands', () => {
  assert.equal(normalizeDecimalInput('0.500', ','), '0.500');
  assert.equal(normalizeDecimalInput('0.125', ','), '0.125');
  assert.equal(normalizeDecimalInput('00.500', ','), '00.500');
});

test('comma locale: real dot-grouped thousands still normalise', () => {
  assert.equal(normalizeDecimalInput('1.250', ',', 2), '1250');
  assert.equal(normalizeDecimalInput('1.250,5', ','), '1250.5');
  assert.equal(normalizeDecimalInput('125,50', ','), '125.50');
  assert.equal(normalizeDecimalInput('12.345.678,9', ','), '12345678.9');
});
