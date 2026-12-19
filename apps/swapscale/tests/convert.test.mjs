import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convert, formatNumber, roundSignificant, symbolsFromSample } from '../src/convert.ts';
import { CATEGORIES } from '../src/units.ts';

const near = (actual, expected, digits = 9) =>
  assert.equal(roundSignificant(actual, digits), roundSignificant(expected, digits), `${actual} ≉ ${expected}`);
const v = (value, from, to) => {
  const r = convert(value, from, to);
  assert.equal(r.kind, 'value', `${from}→${to}`);
  return r.value;
};

test('exact definitions', () => {
  near(v(1, 'in', 'cm'), 2.54);
  near(v(1, 'ft', 'in'), 12);
  near(v(1, 'mi', 'km'), 1.609344);
  near(v(1, 'nmi', 'm'), 1852);
  near(v(1, 'lb', 'g'), 453.59237);
  near(v(1, 'lb', 'oz'), 16);
  near(v(1, 'st', 'lb'), 14);
  near(v(1, 'tonUS', 'lb'), 2000);
  near(v(1, 'galUS', 'l'), 3.785411784);
  near(v(1, 'galUS', 'flozUS'), 128);
  near(v(1, 'cupUS', 'tbsp'), 16);
  near(v(1, 'tbsp', 'tsp'), 3);
  near(v(1, 'cupUS', 'ml'), 236.5882365);
  near(v(1, 'galUK', 'ptUK'), 8);
  near(v(1, 'ptUK', 'flozUK'), 20);
  near(v(1, 'ac', 'ft2'), 43560);
  near(v(1, 'mi2', 'ac'), 640);
  near(v(1, 'ha', 'm2'), 10000);
  near(v(100, 'kmh', 'mps'), 27.7777777778);
  near(v(1, 'kn', 'kmh'), 1.852);
  near(v(1, 'wk', 'h'), 168);
  near(v(1, 'gib', 'mib'), 1024);
  near(v(1, 'byte', 'bit'), 8);
  near(v(1, 'atm', 'kpa'), 101.325);
  near(v(1, 'psi', 'pa'), 6894.75729317, 9);
  near(v(1, 'kcal', 'kj'), 4.184);
  near(v(1, 'kwh', 'j'), 3.6e6);
});

test('temperature is affine, not proportional', () => {
  near(v(0, 'c', 'f'), 32);
  near(v(100, 'c', 'f'), 212);
  near(v(-40, 'c', 'f'), -40);
  near(v(98.6, 'f', 'c'), 37);
  near(v(0, 'k', 'c'), -273.15);
  near(v(0, 'f', 'k'), 255.372222222);
  assert.equal(convert(-300, 'c', 'f').belowAbsoluteZero, true);
  assert.equal(convert(-273.15, 'c', 'k').belowAbsoluteZero, false);
  assert.equal(convert(-1, 'k', 'k').belowAbsoluteZero, true);
  assert.equal(convert(5, 'm', 'ft').belowAbsoluteZero, false);
});

test('fuel economy is reciprocal, and zero has no conversion', () => {
  near(v(10, 'l100km', 'kml'), 10);
  near(v(5, 'l100km', 'kml'), 20);
  near(v(30, 'mpgUS', 'l100km'), 7.84048611);
  near(v(1, 'mpgUS', 'mpgUK'), 4.54609 / 3.785411784);
  near(v(20, 'kml', 'mpgUS'), 47.0429167, 8);
  assert.deepEqual(convert(0, 'l100km', 'mpgUS'), { kind: 'none' });
  assert.equal(v(0, 'mpgUS', 'kml'), 0);
  near(v(20, 'kml', 'mpgUK'), 56.4961873, 8);
  assert.deepEqual(convert(0, 'mpgUS', 'l100km'), { kind: 'none' });
  assert.deepEqual(convert(Number.NaN, 'm', 'ft'), { kind: 'none' });
});

test('every pair round-trips', () => {
  for (const c of CATEGORIES) for (const a of c.units) for (const b of c.units) {
    const there = v(7.25, a.id, b.id);
    near(v(there, b.id, a.id), 7.25, 9);
  }
});

test('rounding removes binary noise', () => {
  assert.equal(roundSignificant(2.5399999999999996, 6), 2.54);
  assert.equal(roundSignificant(-0.0000001, 2), -0.0000001);
  assert.equal(roundSignificant(0, 6), 0);
  assert.equal(Object.is(roundSignificant(-1e-20 * 0, 6), -0), false);
});

test('locale marks are read from a formatted sample', () => {
  assert.deepEqual(symbolsFromSample('1,234,567.5'), { decimal: '.', group: ',' });
  assert.deepEqual(symbolsFromSample('1.234.567,5'), { decimal: ',', group: '.' });
  assert.deepEqual(symbolsFromSample('1\u202f234\u202f567,5'), { decimal: ',', group: '\u202f' });
  assert.deepEqual(symbolsFromSample("1'234'567.5"), { decimal: '.', group: "'" });
  assert.deepEqual(symbolsFromSample('1234567.5'), { decimal: '.', group: '' });
  assert.deepEqual(symbolsFromSample(new Intl.NumberFormat('en-US').format(1234567.5)), { decimal: '.', group: ',' });
});

test('formatting keeps the plate short', () => {
  const en = { decimal: '.', group: ',' };
  const de = { decimal: ',', group: '.' };
  assert.equal(formatNumber(2.5399999999999996, 6, en).text, '2.54');
  assert.equal(formatNumber(1234567.891, 10, en).text, '1,234,567.891');
  assert.equal(formatNumber(1234567.891, 10, de).text, '1.234.567,891');
  assert.equal(formatNumber(1234, 6, en).text, '1234');
  assert.equal(formatNumber(-40, 6, en).text, '−40');
  assert.equal(formatNumber(0.00012345678, 4, en).text, '0.0001235');
  assert.equal(formatNumber(3.6e15, 6, en).text, '3.6 × 10¹⁵');
  assert.equal(formatNumber(1.5e-9, 6, de).text, '1,5 × 10⁻⁹');
  assert.equal(formatNumber(1.5e-9, 6, de).spoken, '1,5 × 10^-9');
  assert.equal(formatNumber(0, 6, en).text, '0');
  assert.equal(formatNumber(999999.6, 6, en).text, '1,000,000');
});
