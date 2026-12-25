import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CM,
  entryOf,
  fraction,
  grainsOf,
  INCH,
  METRE,
  MM,
  orderStep,
  press,
  roundUp,
  sayLength,
  sayOrder,
  SIXTEENTH,
  START_ENTRY,
  writeLength,
  writeOrder,
  YARD,
} from '../src/core/grain.ts';
import { seeded } from './bench.mjs';

test('inches and millimetres share one grid exactly, and halves stay whole', () => {
  assert.equal(INCH, 16 * SIXTEENTH);
  assert.equal(INCH * 10, MM * 254);
  assert.equal(YARD * 10000, METRE * 9144);
  for (const unit of [SIXTEENTH, MM]) assert.equal(unit % 2, 0);
});

const type = (keys, ruler) => keys.reduce((e, k) => press(e, k, ruler), START_ENTRY);

test('the keypad: inches with fractions', () => {
  assert.equal(grainsOf(type(['2', '4', '1/2'], 'inch'), 'inch'), 24.5 * INCH);
  assert.equal(
    grainsOf(type(['2', '4', '1/2', '1/16'], 'inch'), 'inch'),
    24 * INCH + 9 * SIXTEENTH,
  );
  assert.equal(
    grainsOf(type(['3', '3/4', '1/16', '1/16'], 'inch'), 'inch'),
    3.75 * INCH,
    'the sixteenth goes on and off',
  );
  assert.equal(
    grainsOf(type(['3', '3/4', '3/4'], 'inch'), 'inch'),
    3 * INCH,
    'the same fraction again takes it off',
  );
  assert.equal(grainsOf(type(['7/8'], 'inch'), 'inch'), 14 * SIXTEENTH);
  assert.equal(grainsOf(type(['1', '2', 'back'], 'inch'), 'inch'), INCH);
  assert.equal(
    grainsOf(type(['1', '1/8', 'back'], 'inch'), 'inch'),
    INCH,
    'back takes the fraction first',
  );
  assert.equal(grainsOf(START_ENTRY, 'inch'), 0);
});

test('the keypad: centimetres with one decimal', () => {
  assert.equal(grainsOf(type(['6', '2', '.', '5'], 'metric'), 'metric'), 62.5 * CM);
  assert.equal(
    grainsOf(type(['6', '2', '.', '5', '7'], 'metric'), 'metric'),
    62.5 * CM,
    'a second decimal is not taken',
  );
  assert.equal(grainsOf(type(['.', '5'], 'metric'), 'metric'), 5 * MM);
  assert.equal(grainsOf(type(['1', '.', 'back', '0'], 'metric'), 'metric'), 10 * CM);
  assert.equal(grainsOf(type(['1', '1/2'], 'metric'), 'metric'), CM, 'fractions belong to inches');
});

test('nobody types a number too long to mean anything', () => {
  const e = type([...'123456789'], 'inch');
  assert.equal(e.whole, '12345');
});

test('every length that can be typed comes back as it was typed', () => {
  for (let s = 0; s <= 16 * 130; s += 1)
    assert.equal(grainsOf(entryOf(s * SIXTEENTH, 'inch'), 'inch'), s * SIXTEENTH);
  for (let mm = 0; mm <= 3300; mm += 1)
    assert.equal(grainsOf(entryOf(mm * MM, 'metric'), 'metric'), mm * MM);
});

test('fractions are reduced and written as on a tape', () => {
  assert.deepEqual(fraction(24.5 * INCH), { whole: 24, top: 1, bottom: 2 });
  assert.deepEqual(fraction(6 * SIXTEENTH), { whole: 0, top: 3, bottom: 8 });
  assert.deepEqual(fraction(5 * INCH), { whole: 5, top: 0, bottom: 1 });
  assert.deepEqual(fraction(INCH - 1), { whole: 1, top: 0, bottom: 1 }, 'rounding carries over');
  assert.equal(writeLength(24.5 * INCH, 'inch'), '24 1/2 in');
  assert.equal(writeLength(0.375 * INCH, 'inch'), '3/8 in');
  assert.equal(writeLength(0, 'inch'), '0 in');
  assert.equal(writeLength(62.5 * CM, 'metric'), '62.5 cm');
  assert.equal(writeLength(60 * CM, 'metric'), '60 cm');
});

test('a screen reader gets words', () => {
  assert.equal(sayLength(24.5 * INCH, 'inch'), '24 and 1 half inches');
  assert.equal(sayLength(INCH, 'inch'), '1 inch');
  assert.equal(sayLength(0.75 * INCH, 'inch'), '3 quarters of an inch');
  assert.equal(sayLength(2 * INCH + 6 * SIXTEENTH, 'inch'), '2 and 3 eighths inches');
  assert.equal(sayLength(62.5 * CM, 'metric'), '62.5 centimeters');
  assert.equal(sayOrder(7.625 * YARD, 'inch'), '7 and 5 eighths yards');
  assert.equal(sayOrder(7.1 * METRE, 'metric'), '7.1 meters');
});

test('orders are rounded up to an eighth of a yard or ten centimetres, never down', () => {
  assert.equal(orderStep('inch') * 8, YARD);
  assert.equal(orderStep('metric') * 10, METRE);
  assert.equal(roundUp(0, 10), 0);
  assert.equal(roundUp(1, 10), 10);
  assert.equal(roundUp(20, 10), 20);
  assert.equal(writeOrder(7.625 * YARD, 'inch'), '7 5/8 yd');
  assert.equal(writeOrder(8 * YARD, 'inch'), '8 yd');
  assert.equal(writeOrder(7.1 * METRE, 'metric'), '7.1 m');
  const r = seeded(5);
  for (let i = 0; i < 500; i += 1) {
    const [g, ruler] = [r.whole(0, 30_000_000), r.pick(['inch', 'metric'])];
    const up = roundUp(g, orderStep(ruler));
    assert.ok(up >= g && up - g < orderStep(ruler) && up % orderStep(ruler) === 0);
  }
});
