import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ceilTo, fabricText, sizeText, spokenSize, stepBy } from '../src/core/measure.ts';

test('inch lengths are counted in sixteenths and printed as reduced fractions', () => {
  // 40 sixteenths = 2 and 8/16 = 2 1/2. 110 = 6 and 14/16 = 6 7/8. 25 = 1 and 9/16.
  for (const [n, text] of [
    [40, '2 1/2 in'],
    [110, '6 7/8 in'],
    [25, '1 9/16 in'],
    [32, '2 in'],
    [12, '3/4 in'],
    [0, '0 in'],
  ])
    assert.equal(sizeText(n, 'in'), text);
});

test('metric lengths are counted in millimetres and printed in centimetres', () => {
  for (const [n, text] of [
    [176, '17.6 cm'],
    [300, '30 cm'],
    [65, '6.5 cm'],
    [5, '0.5 cm'],
  ])
    assert.equal(sizeText(n, 'cm'), text);
});

test('sizes can be read aloud', () => {
  assert.equal(spokenSize(40, 'in'), '2 and 1/2 inches');
  assert.equal(spokenSize(16, 'in'), '1 inch');
  assert.equal(spokenSize(12, 'in'), '3/4 inch');
  assert.equal(spokenSize(176, 'cm'), '17.6 centimeters');
});

test('fabric amounts use eighths of a yard or tenths of a metre', () => {
  // One yard = 36 in = 576 sixteenths; an eighth = 72.
  for (const [n, text] of [
    [72, '1/8 yd'],
    [288, '1/2 yd'],
    [576, '1 yd'],
    [576 + 3 * 72, '1 3/8 yd'],
  ])
    assert.equal(fabricText(n, 'in'), text);
  assert.equal(fabricText(1300, 'cm'), '1.3 m');
  assert.equal(fabricText(2000, 'cm'), '2 m');
});

test('a stepper lands on its own steps and stops at the ends', () => {
  const range = { min: 48, max: 384, step: 8 };
  assert.equal(stepBy(192, 1, range), 200);
  assert.equal(stepBy(192, -1, range), 184);
  // From between two steps it goes to the next one, not past it.
  assert.equal(stepBy(195, 1, range), 200);
  assert.equal(stepBy(195, -1, range), 192);
  assert.equal(stepBy(384, 1, range), 384);
  assert.equal(stepBy(48, -1, range), 48);
});

test('rounding up never rounds down and leaves exact multiples alone', () => {
  assert.equal(ceilTo(1100, 72), 1152);
  assert.equal(ceilTo(1152, 72), 1152);
  assert.equal(ceilTo(0, 72), 0);
});
