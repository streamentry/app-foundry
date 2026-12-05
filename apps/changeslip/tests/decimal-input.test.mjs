import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  deviceDecimalSeparator, formatMinorForEdit, formatQuantity, formatRatePercent, normalizeDecimalInput,
  parseChangeOrderFields, parseMoney, parseQuantity, parseRatePercent, previewLineTotal, previewTotals,
} from '../src/domain/index.ts';

test('normalizeDecimalInput with "." leaves text unchanged', () => {
  for (const t of ['', '  ', '125.50', '1,250', '1,250.00', '125,50', '1.250,5', '-18.5']) {
    assert.equal(normalizeDecimalInput(t, '.'), t);
  }
});

test('normalizeDecimalInput with "," rewrites to canonical form', () => {
  assert.equal(normalizeDecimalInput('125,50', ','), '125.50');
  assert.equal(normalizeDecimalInput('1.250', ','), '1250');
  assert.equal(normalizeDecimalInput('1.250,5', ','), '1250.5');
  assert.equal(normalizeDecimalInput('1.250.000,25', ','), '1250000.25');
  assert.equal(normalizeDecimalInput('-18,5', ','), '-18.5');
  assert.equal(normalizeDecimalInput('-1.250,5', ','), '-1250.5');
  assert.equal(normalizeDecimalInput(' 125,5 ', ','), ' 125.5 ');
});

test('normalizeDecimalInput with "," leaves other text unchanged', () => {
  for (const t of ['', '  ', '12.5', '1,2,3', '1,2.3', 'abc', '12.34.5', '1250']) {
    assert.equal(normalizeDecimalInput(t, ','), t);
  }
});

test('deviceDecimalSeparator returns "." or ","', () => {
  assert.ok(['.', ','].includes(deviceDecimalSeparator()));
});

test('parseMoney accepts a decimal comma and is unchanged for "."', () => {
  assert.equal(parseMoney('125,50', ','), parseMoney('125.50', '.'));
  assert.equal(parseMoney('125,50', ','), 12_550);
  assert.equal(parseMoney('1.250,50', ','), 125_050);
  assert.equal(parseMoney('12.5', ','), 1_250);
  assert.equal(parseMoney('', ','), null);
  assert.equal(parseMoney('1,250.00'), 125_000);
  assert.throws(() => parseMoney('125,50'), RangeError);
  assert.throws(() => parseMoney('1,2,3', ','), RangeError);
});

test('parseQuantity accepts a decimal comma and is unchanged for "."', () => {
  assert.equal(parseQuantity('2,5', ','), parseQuantity('2.5', '.'));
  assert.equal(parseQuantity('2,5', ','), 250);
  assert.equal(parseQuantity('2.5'), 250);
  assert.throws(() => parseQuantity('2,5'), RangeError);
});

test('parseRatePercent accepts a decimal comma and is unchanged for "."', () => {
  assert.equal(parseRatePercent('8,25', ','), parseRatePercent('8.25', '.'));
  assert.equal(parseRatePercent('8,25', ','), 825);
  assert.equal(parseRatePercent('', ','), 0);
  assert.equal(parseRatePercent('8.25'), 825);
  assert.throws(() => parseRatePercent('8,25'), RangeError);
});

test('form parsers pass the separator through', () => {
  const f = {
    title: 't', description: 'd', reason: 'clientRequest', isCredit: false, timeDays: '1', taxPercent: '8,25',
    lines: [{ key: 'l1', description: 'x', qty: '2,5', unit: 'hr', price: '120,50' }],
  };
  const comma = parseChangeOrderFields(f, ',');
  const dot = parseChangeOrderFields({ ...f, taxPercent: '8.25', lines: [{ ...f.lines[0], qty: '2.5', price: '120.50' }] });
  assert.deepEqual(comma, dot);
  assert.equal(previewLineTotal(f.lines[0], ','), previewLineTotal({ ...f.lines[0], qty: '2.5', price: '120.50' }));
  assert.deepEqual(previewTotals(f, ','), previewTotals({ ...f, taxPercent: '8.25', lines: [{ ...f.lines[0], qty: '2.5', price: '120.50' }] }));
  assert.equal(previewTotals(f), null);
  assert.throws(() => parseChangeOrderFields(f), /Line 1/);
});

test('edit-box text round-trips with ","', () => {
  for (const minor of [0, 7, 125_000, 125_050, 123_456_789, 10_000_000_000]) {
    const text = formatMinorForEdit(minor, ',');
    assert.equal(parseMoney(text, ','), minor);
    assert.equal(parseMoney(formatMinorForEdit(minor), '.'), minor);
  }
  assert.equal(formatMinorForEdit(125_000, ','), '1250,00');
  assert.equal(formatMinorForEdit(125_000), '1250.00');
  for (const q of [1, 25, 150, 200, 99_999_999]) assert.equal(parseQuantity(formatQuantity(q, ','), ','), q);
  for (const b of [25, 825, 10_000]) assert.equal(parseRatePercent(formatRatePercent(b, ','), ','), b);
  assert.equal(formatQuantity(150, ','), '1,5');
  assert.equal(formatRatePercent(825), '8.25');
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
