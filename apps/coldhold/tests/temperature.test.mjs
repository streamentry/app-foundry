import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cToF, deviceDecimalSeparator, displayEntry, formatTemp, formatTenths, fromScale, fToC, keypadPress, MAX_TENTHS_C, MIN_TENTHS_C, parseDisplayTenths,
  parseTempInput, roundDiv, spokenEntry, spokenTemp, toScale,
} from '../src/domain/temperature.ts';

test('roundDiv rounds to nearest, halves away from zero', () => {
  assert.equal(roundDiv(1, 2), 1);
  assert.equal(roundDiv(-1, 2), -1);
  assert.equal(roundDiv(5, 2), 3);
  assert.equal(roundDiv(-5, 2), -3);
  assert.equal(roundDiv(4, 2), 2);
  assert.equal(roundDiv(7, 5), 1);
  assert.equal(roundDiv(8, 5), 2);
  assert.equal(roundDiv(-7, 5), -1);
  assert.equal(roundDiv(-8, 5), -2);
  assert.throws(() => roundDiv(1.5, 2), RangeError);
  assert.throws(() => roundDiv(1, 0), RangeError);
});

test('Celsius tenths convert to Fahrenheit tenths with explicit rounding', () => {
  assert.equal(cToF(50), 410); // 5.0 C = 41.0 F
  assert.equal(cToF(0), 320);
  assert.equal(cToF(-180), -4); // -18.0 C = -0.4 F
  assert.equal(cToF(570), 1346); // 57.0 C = 134.6 F
  assert.equal(cToF(375), 995); // 37.5 C = 99.5 F
  assert.equal(cToF(1), 322); // 32.18 rounds to 32.2
  assert.equal(cToF(2), 324); // 32.36 rounds to 32.4
  assert.equal(cToF(3), 325); // 32.54 rounds to 32.5
  assert.equal(cToF(-400), -400); // -40 is the same on both scales
  assert.equal(cToF(1000), 2120); // boiling
  assert.equal(cToF(44.4), 400); // 4.44 C, how 40 F is stored
  assert.throws(() => cToF(1.55), RangeError);
});

test('Fahrenheit tenths convert to hundredths of a degree Celsius with explicit rounding', () => {
  assert.equal(fToC(410), 50);
  assert.equal(fToC(411), 50.6); // 50.56 rounds up
  assert.equal(fToC(409), 49.4); // 49.44 rounds down
  assert.equal(fToC(1350), 572.2);
  assert.equal(fToC(320), 0);
  assert.equal(fToC(0), -177.8); // -177.78
  assert.equal(fToC(-1), -178.3); // -178.33
  assert.equal(fToC(1), -177.2); // -177.22
  assert.equal(fToC(-400), -400);
  assert.equal(Object.is(fToC(320), -0), false);
  assert.throws(() => fToC(0.5), RangeError);
});

test('scale helpers pick the right direction', () => {
  assert.equal(toScale(50, 'C'), 50);
  assert.equal(toScale(50, 'F'), 410);
  assert.equal(fromScale(410, 'F'), 50);
  assert.equal(fromScale(50, 'C'), 50);
});

test('Celsius to Fahrenheit and back stays within one Celsius tenth', () => {
  for (let c = MIN_TENTHS_C; c <= MAX_TENTHS_C; c += 7) {
    assert.ok(Math.abs(fToC(cToF(c)) - c) <= 1, `round trip ${c}`);
  }
});

test('formatting uses one decimal with no float arithmetic', () => {
  assert.equal(formatTenths(410), '41.0');
  assert.equal(formatTenths(-185), '-18.5');
  assert.equal(formatTenths(-4), '-0.4');
  assert.equal(formatTenths(0), '0.0');
  assert.equal(formatTenths(5), '0.5');
  assert.equal(formatTenths(1350), '135.0');
  assert.equal(formatTemp(50, 'F'), '41.0°F');
  assert.equal(formatTemp(50, 'C'), '5.0°C');
  assert.equal(formatTemp(-180, 'F'), '-0.4°F');
  assert.equal(spokenTemp(-180, 'C'), 'minus 18.0 degrees Celsius');
  assert.equal(spokenTemp(50, 'F'), '41.0 degrees Fahrenheit');
});

test('a value is spoken in words while it is typed, exactly as far as it was typed', () => {
  assert.equal(spokenEntry('5', 'C'), '5 degrees Celsius');
  assert.equal(spokenEntry('-19.5', 'C'), 'minus 19.5 degrees Celsius');
  assert.equal(spokenEntry('-19.5', 'F', ','), 'minus 19,5 degrees Fahrenheit');
  assert.equal(spokenEntry('', 'C'), null);
  assert.equal(spokenEntry('-', 'C'), 'minus degrees Celsius', 'the sign is heard before the first digit');
});

test('entry text parsing is strict', () => {
  assert.equal(parseDisplayTenths(''), null);
  assert.equal(parseDisplayTenths('  '), null);
  assert.equal(parseDisplayTenths('41'), 410);
  assert.equal(parseDisplayTenths('41.5'), 415);
  assert.equal(parseDisplayTenths('0.5'), 5);
  assert.equal(parseDisplayTenths('-18.0'), -180);
  assert.equal(parseDisplayTenths('-0.4'), -4);
  assert.equal(Object.is(parseDisplayTenths('-0'), -0), false);
  for (const bad of ['.5', '5.', '1.25', '1e2', '1,25', ',5', 'abc', '--1', '1000', '-', '+3', '4 1']) {
    assert.throws(() => parseDisplayTenths(bad), RangeError, bad);
  }
});

test('parseTempInput converts to Celsius tenths and enforces the thermometer range', () => {
  assert.equal(parseTempInput('41', 'F'), 50);
  assert.equal(parseTempInput('41.1', 'F'), 50.6);
  assert.equal(parseTempInput('5', 'C'), 50);
  assert.equal(parseTempInput('-18', 'C'), -180);
  assert.equal(parseTempInput('300', 'C'), MAX_TENTHS_C);
  assert.equal(parseTempInput('-60', 'C'), MIN_TENTHS_C);
  assert.equal(parseTempInput('', 'F'), null);
  assert.throws(() => parseTempInput('300.1', 'C'), RangeError);
  assert.throws(() => parseTempInput('-60.1', 'C'), RangeError);
  assert.throws(() => parseTempInput('999', 'F'), RangeError);
});

test('keypad builds strict entries and respects its limits', () => {
  const type = (keys) => keys.reduce((text, k) => keypadPress(text, k), '');
  assert.equal(type(['3', '8', '.', '5']), '38.5');
  assert.equal(type(['3', '8', '.', '5', '2']), '38.5'); // only one decimal
  assert.equal(type(['1', '2', '3', '4']), '123'); // three whole digits
  assert.equal(type(['.', '5']), '0.5');
  assert.equal(type(['0', '0', '5']), '5');
  assert.equal(type(['0', '.', '.', '5']), '0.5');
  assert.equal(type(['sign', '1', '8']), '-18');
  assert.equal(type(['1', '8', 'sign']), '-18');
  assert.equal(type(['1', '8', 'sign', 'sign']), '18');
  assert.equal(type(['sign', '.', '4']), '-0.4');
  assert.equal(type(['1', '2', 'back']), '1');
  assert.equal(type(['1', 'back']), '');
  assert.equal(type(['sign', '1', 'back']), '-');
  assert.equal(type(['back']), '');
  assert.equal(type(['sign', '0', '5']), '-5');
  for (const text of ['38.5', '-18', '0.5', '-0.4', '123']) assert.doesNotThrow(() => parseDisplayTenths(text));
});

test('parseDisplayTenths accepts a comma decimal point', () => {
  assert.equal(parseDisplayTenths('5,0'), 50);
  assert.equal(parseDisplayTenths('-18,5'), -185);
  assert.throws(() => parseDisplayTenths('1,2,3'));
});

test('display formatters use the given decimal separator; the default stays "."', () => {
  assert.equal(formatTenths(-185, ','), '-18,5');
  assert.equal(formatTenths(-185), '-18.5');
  assert.equal(formatTemp(50, 'C', ','), '5,0°C');
  assert.equal(spokenTemp(-180, 'C', ','), 'minus 18,0 degrees Celsius');
  assert.equal(displayEntry('38.5', ','), '38,5');
  assert.equal(displayEntry('38.5'), '38.5');
  assert.equal(displayEntry('', ','), '');
  // A value shown with "," parses back to the same tenths.
  assert.equal(parseDisplayTenths(formatTenths(-185, ',')), -185);
});

test('deviceDecimalSeparator works without formatToParts (Hermes on iOS)', () => {
  const original = Intl.NumberFormat.prototype.formatToParts;
  Intl.NumberFormat.prototype.formatToParts = undefined;
  try {
    assert.ok(['.', ','].includes(deviceDecimalSeparator()));
  } finally {
    Intl.NumberFormat.prototype.formatToParts = original;
  }
});
