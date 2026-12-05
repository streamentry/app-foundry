import test from 'node:test';
import assert from 'node:assert/strict';
import { deviceDecimalSeparator, normalizeDecimalInput as norm } from '../src/domain/decimalInput.ts';
import {
  bundlesBox, decimalFeetBox, inchBox, lengthDraft, metresBox, moneyBox, parseBundlesPerSquare, parseDecimalFeet,
  parseFeetInches, parseLengthDraft, parseMetres, parseMoney, parsePercent, parseQuantity, percentBox, quantityBox,
} from '../src/domain/units.ts';
import { parseScaled, plainScaled } from '../src/domain/text.ts';

test('deviceDecimalSeparator returns a supported separator', () => {
  assert.ok(['.', ','].includes(deviceDecimalSeparator()));
});

test('normalizeDecimalInput with "." is the identity', () => {
  for (const t of ['', '  ', '12.5', '1,250', '125,50', '-18.5', '1,2,3']) assert.equal(norm(t, '.'), t);
});

test('normalizeDecimalInput with ","', () => {
  assert.equal(norm('1.250', ','), '1250');
  assert.equal(norm('1.250,5', ','), '1250.5');
  assert.equal(norm('1.250.000,25', ','), '1250000.25');
  assert.equal(norm('125,50', ','), '125.50');
  assert.equal(norm('-18,5', ','), '-18.5');
  assert.equal(norm(' 12,5 ', ','), ' 12.5 ');
  assert.equal(norm('-1.250,5', ','), '-1250.5');
  assert.equal(norm('12.5', ','), '12.5');
  assert.equal(norm('', ','), '');
  assert.equal(norm('  ', ','), '  ');
  assert.equal(norm('1,2,3', ','), '1,2,3');
  assert.equal(norm('1.2,3.4', ','), '1.2,3.4');
  assert.equal(norm('abc', ','), 'abc');
});

test('parseScaled accepts a comma decimal and keeps "." behaviour', () => {
  assert.equal(parseScaled('125,50', 2, 'X', ','), parseScaled('125.50', 2, 'X'));
  assert.equal(parseScaled('1.250,5', 2, 'X', ','), 125050);
  assert.equal(parseScaled('1,250.25', 2, 'X'), 125025);
  assert.throws(() => parseScaled('125,50', 2, 'X'), RangeError);
  assert.throws(() => parseScaled('1,2,3', 2, 'X', ','), RangeError);
  assert.equal(parseScaled('  ', 2, 'X', ','), null);
});

test('each parser reads "125,50" with "," the same as "125.50" with "."', () => {
  assert.equal(parseMoney('125,50', ','), parseMoney('125.50'));
  assert.equal(parseQuantity('12,5', ','), parseQuantity('12.5'));
  assert.equal(parsePercent('7,25', 'Tax', undefined, ','), parsePercent('7.25', 'Tax'));
  assert.equal(parseBundlesPerSquare('3,3', ','), parseBundlesPerSquare('3.3'));
  assert.equal(parseDecimalFeet('24,75', 'L', ','), parseDecimalFeet('24.75', 'L'));
  assert.equal(parseMetres('7,47', 'L', ','), parseMetres('7.47', 'L'));
  assert.equal(parseFeetInches('24', '6,5', ','), parseFeetInches('24', '6.5'));
  for (const units of ['imperial', 'metric']) {
    for (const mode of ['plane', 'run']) {
      assert.equal(
        parseLengthDraft(units, mode, { a: '12', b: '3,5' }, 'L', ','),
        parseLengthDraft(units, mode, { a: '12', b: '3.5' }, 'L'),
      );
    }
  }
  assert.equal(parseMoney('1.250,50', ','), 125050);
});

test('"." behaviour is unchanged for existing inputs', () => {
  assert.equal(parseMoney('125.50'), 12550);
  assert.equal(parseMoney('1,250.50'), 125050);
  assert.throws(() => parseMoney('125,5x'), RangeError);
  assert.throws(() => parseMoney('125,50'), RangeError);
});

test('edit boxes round-trip with ","', () => {
  assert.equal(moneyBox(125050, ','), '1250,50');
  assert.equal(parseMoney(moneyBox(125050, ','), ','), 125050);
  assert.equal(moneyBox(125050), '1250.50');
  assert.equal(moneyBox(null, ','), '');
  assert.equal(plainScaled(-1850, 2, ','), '-18,50');
  assert.equal(percentBox(1000, ','), '10');
  assert.equal(percentBox(725, ','), '7,25');
  assert.equal(parsePercent(percentBox(725, ','), 'T', undefined, ','), 725);
  assert.equal(bundlesBox(33, ','), '3,3');
  assert.equal(parseBundlesPerSquare(bundlesBox(33, ','), ','), 33);
  assert.equal(quantityBox(1250, ','), '12,5');
  assert.equal(parseQuantity(quantityBox(1250, ','), ','), 1250);
  assert.equal(inchBox(2465, ','), '6,5');
  const t = parseFeetInches('24', '6,5', ',');
  const d = lengthDraft('imperial', 'plane', t, ',');
  assert.deepEqual(d, { a: '24', b: '6,5' });
  assert.equal(parseLengthDraft('imperial', 'plane', d, 'L', ','), t);
  assert.equal(decimalFeetBox(t, ','), '24,54');
  assert.equal(metresBox(1000, ','), '2,54');
  assert.equal(parseMetres(metresBox(1000, ','), 'L', ','), 1000);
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
