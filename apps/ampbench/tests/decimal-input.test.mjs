import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  deviceDecimalSeparator, normalizeDecimalInput, parseNumber, readPositive, solveOhm, solveVDrop, toEditText,
} from '../src/domain/index.ts';

test('deviceDecimalSeparator returns "." or ","', () => {
  assert.ok(['.', ','].includes(deviceDecimalSeparator()));
});

test('normalizeDecimalInput with "." leaves text unchanged', () => {
  for (const t of ['', '  ', '125.50', '1,250', '125,50', '1.250,5', '-18.5', '1,2,3']) {
    assert.equal(normalizeDecimalInput(t, '.'), t);
  }
});

test('normalizeDecimalInput with "," rewrites to canonical form', () => {
  const cases = [
    ['1.250', '1250'], ['1.250,5', '1250.5'], ['1.250.000', '1250000'], ['125,50', '125.50'], ['-18,5', '-18.5'],
    ['-1.250,5', '-1250.5'], [',5', '.5'], ['12.5', '12.5'], ['', ''], ['  ', '  '], [' 125,50 ', ' 125.50 '],
    ['1,2,3', '1,2,3'], ['12.5,3', '12.5,3'], ['1.25,5', '1.25,5'], ['abc', 'abc'], ['1.2345', '1.2345'],
  ];
  for (const [input, expected] of cases) assert.equal(normalizeDecimalInput(input, ','), expected, input);
});

test('parseNumber: comma region matches dot region and "." is unchanged', () => {
  assert.equal(parseNumber('125,50', ','), parseNumber('125.50', '.'));
  assert.equal(parseNumber('1.250,5', ','), 1250.5);
  assert.equal(parseNumber('1.250', ','), 1250);
  assert.equal(parseNumber('12.5', ','), 12.5);
  assert.equal(parseNumber('-18,5', ','), -18.5);
  assert.equal(parseNumber('', ','), null);
  assert.equal(parseNumber('12.5'), 12.5);
  assert.equal(parseNumber('1.250'), 1.25);
  assert.throws(() => parseNumber('1,234.5'), RangeError);
  assert.throws(() => parseNumber('1,2,3', ','), RangeError);
});

test('readPositive: comma region', () => {
  assert.deepEqual(readPositive('125,50', ','), readPositive('125.50', '.'));
  assert.equal(readPositive('125,50', ',').value, 125.5);
  assert.equal(readPositive('0,0', ',').error, 'Must be greater than zero.');
  assert.equal(readPositive('1,2,3', ',').value, null);
  assert.deepEqual(readPositive('12,5'), { value: 12.5, error: null });
});

test('solveOhm: "125,50" with "," equals "125.50" with "."', () => {
  const dot = solveOhm({ v: '125.50', i: '2.5', r: '', p: '' }, '.');
  const comma = solveOhm({ v: '125,50', i: '2,5', r: '', p: '' }, ',');
  assert.equal(dot.status, 'ok');
  assert.deepEqual(comma.calculation.outputs.map((o) => o.value), dot.calculation.outputs.map((o) => o.value));
  assert.equal(solveOhm({ v: '1.250', i: '2,5', r: '', p: '' }, ',').calculation.inputs[0].value, 1250);
  const same = solveOhm({ v: '12.5', i: '2.5', r: '', p: '' });
  assert.equal(same.status, 'ok');
});

test('solveVDrop: comma entry equals dot entry for every decimal field', () => {
  const base = {
    system: 'single', material: 'copper', sizeMode: 'cm', size: '', lengthUnit: 'ft', limit: '3.5',
  };
  const dot = solveVDrop({ ...base, k: '12.9', cm: '66360.5', length: '200.5', current: '100.25', voltage: '240.5', limit: '3.5' }, '.');
  const comma = solveVDrop({ ...base, k: '12,9', cm: '66.360,5', length: '200,5', current: '100,25', voltage: '240,5', limit: '3,5' }, ',');
  assert.equal(dot.status, 'ok');
  assert.equal(comma.status, 'ok');
  assert.deepEqual(comma.calculation.outputs.map((o) => o.value), dot.calculation.outputs.map((o) => o.value));
  assert.deepEqual(comma.calculation.inputs.map((i) => i.value), dot.calculation.inputs.map((i) => i.value));
});

test('edit-box text round-trips with "," and is unchanged with "."', () => {
  assert.equal(toEditText('12.9'), '12.9');
  assert.equal(toEditText('12.9', ','), '12,9');
  for (const v of ['12.9', '21.2', '1250.5', '0.5']) {
    assert.equal(parseNumber(toEditText(v, ','), ','), Number(v));
    assert.equal(parseNumber(toEditText(v, '.'), '.'), Number(v));
  }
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

import { localizeDecimals } from '../src/domain/decimalInput.ts';

test('localizeDecimals rewrites only decimal points between digits, for display', () => {
  assert.equal(localizeDecimals('230 ÷ 2.5 = 92', ','), '230 ÷ 2,5 = 92');
  assert.equal(localizeDecimals('9.2', ','), '9,2');
  assert.equal(localizeDecimals('V = I × R', ','), 'V = I × R');
  assert.equal(localizeDecimals('Rounded to 3 s.f.', ','), 'Rounded to 3 s.f.');
  assert.equal(localizeDecimals('9.2', '.'), '9.2');
});
