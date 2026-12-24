import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatLength,
  formatPerLength,
  formatWeight,
  netGrams,
  parseLength,
  parseWeight,
  weightText,
} from '../src/domain/weight.ts';
import { pressKey } from '../src/domain/keypad.ts';

test('net weight is the scale minus the crates, never below zero', () => {
  assert.equal(netGrams(13_000, 1800, 1), 11_200);
  assert.equal(netGrams(13_000, 1800, 3), 7600);
  assert.equal(netGrams(13_000, 1800, 0), 13_000);
  assert.equal(netGrams(3000, 1800, 2), 0);
});

test('weights are typed in the chosen unit and kept as whole grams', () => {
  assert.equal(parseWeight('12.35', 'kg'), 12_350);
  assert.equal(parseWeight('12,5', 'kg'), 12_500);
  assert.equal(parseWeight('.5', 'kg'), 500);
  assert.equal(parseWeight('10', 'lb'), 4536);
  assert.equal(parseWeight('', 'kg'), null);
  assert.equal(parseWeight('.', 'kg'), null);
  assert.equal(parseWeight('1.2.3', 'kg'), null);
  assert.equal(parseWeight('-4', 'kg'), null);
  assert.equal(parseWeight('1e3', 'kg'), null);
  assert.equal(parseWeight('0', 'kg'), 0);
});

test('weights read back without noise', () => {
  assert.equal(formatWeight(11_200, 'kg'), '11.2 kg');
  assert.equal(formatWeight(12_000, 'kg'), '12 kg');
  assert.equal(formatWeight(12_345, 'kg'), '12.35 kg');
  assert.equal(formatWeight(4536, 'lb'), '10 lb');
  assert.equal(formatWeight(5000, 'lb'), '11.02 lb');
  assert.equal(formatWeight(700, 'lb'), '1.54 lb');
  assert.equal(weightText(0, 'kg'), '0');
  assert.equal(formatWeight(1_234_500, 'kg'), '1,234.5 kg');
});

test('a pound value typed in comes back as typed', () => {
  for (const typed of ['0.5', '1', '2.5', '10', '37.5', '250']) {
    assert.equal(weightText(parseWeight(typed, 'lb'), 'lb'), typed);
  }
});

test('bed lengths in metres or feet, kept as centimetres', () => {
  assert.equal(parseLength('30', 'm'), 3000);
  assert.equal(parseLength('7.5', 'm'), 750);
  assert.equal(parseLength('100', 'ft'), 3048);
  assert.equal(parseLength('0', 'm'), null);
  assert.equal(parseLength('abc', 'm'), null);
  assert.equal(formatLength(3000, 'm'), '30 m');
  assert.equal(formatLength(3048, 'ft'), '100 ft');
  assert.equal(formatLength(750, 'm'), '7.5 m');
});

test('yield per length of bed follows both units', () => {
  // 60 kg from a 30 m bed.
  assert.equal(formatPerLength(60_000, 3000, 'kg', 'm'), '2 kg/m');
  // 100 lb from a 100 ft bed.
  assert.equal(formatPerLength(45_359, 3048, 'lb', 'ft'), '1 lb/ft');
  assert.equal(formatPerLength(0, 3000, 'kg', 'm'), '0 kg/m');
});

test('the keypad builds a number the scale could show', () => {
  const type = (keys, start = '') =>
    [...keys].reduce((t, k) => pressKey(t, k === '<' ? 'back' : k), start);
  assert.equal(type('12.35'), '12.35');
  assert.equal(type('12.356'), '12.35');
  assert.equal(type('1..2'), '1.2');
  assert.equal(type('.5'), '0.5');
  assert.equal(type('007'), '7');
  assert.equal(type('0.0'), '0.0');
  assert.equal(type('12<'), '1');
  assert.equal(type('<'), '');
  assert.equal(type('123456'), '12345');
  assert.equal(pressKey('12.3', 'clear'), '');
});
