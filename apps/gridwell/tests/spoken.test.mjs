import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mistakesLabel, spokenTime } from '../src/spoken.ts';

test('spokenTime reads zero and sub-second values as 0 seconds', () => {
  assert.equal(spokenTime(0), '0 seconds');
  assert.equal(spokenTime(999), '0 seconds');
});

test('spokenTime uses singular units for 1', () => {
  assert.equal(spokenTime(1000), '1 second');
  assert.equal(spokenTime(60_000), '1 minute');
  assert.equal(spokenTime(3_600_000), '1 hour');
  assert.equal(spokenTime(61_000), '1 minute 1 second');
});

test('spokenTime reads seconds and mixed units', () => {
  assert.equal(spokenTime(59_000), '59 seconds');
  assert.equal(spokenTime(268_000), '4 minutes 28 seconds');
  assert.equal(spokenTime(3_723_000), '1 hour 2 minutes 3 seconds');
});

test('spokenTime omits zero-valued units', () => {
  assert.equal(spokenTime(7_201_000), '2 hours 1 second');
});

test('spokenTime treats negative or non-finite input as 0', () => {
  assert.equal(spokenTime(-5), '0 seconds');
  assert.equal(spokenTime(Number.NaN), '0 seconds');
  assert.equal(spokenTime(Number.POSITIVE_INFINITY), '0 seconds');
});

test('mistakesLabel pluralises counts', () => {
  assert.equal(mistakesLabel(0), 'No mistakes');
  assert.equal(mistakesLabel(1), '1 mistake');
  assert.equal(mistakesLabel(2), '2 mistakes');
});
