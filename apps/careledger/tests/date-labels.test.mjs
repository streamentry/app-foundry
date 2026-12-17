import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('dateLabel formats a key in the given locale', () => {
  assert.equal(d.dateLabel('2026-12-05', 'en-US'), 'Dec 5, 2026');
  assert.equal(d.dateLabel('2026-12-05', 'en-GB'), '5 Dec 2026');
  const de = d.dateLabel('2026-12-05', 'de-DE');
  assert.ok(de.includes('2026'), de);
  assert.ok(de.includes('5.'), de);
});

test('dateLabel does not shift a date at the year boundary', () => {
  assert.equal(d.dateLabel('2026-01-01', 'en-US'), 'Jan 1, 2026');
  assert.equal(d.dateLabel('2026-12-31', 'en-US'), 'Dec 31, 2026');
});

test('monthLabel formats a month key in the given locale', () => {
  assert.equal(d.monthLabel('2026-12', 'en-US'), 'December 2026');
  assert.equal(d.monthLabel('2026-01', 'en-US'), 'January 2026');
});

test('display labels return the input unchanged when it is not a valid key', () => {
  for (const bad of ['2026-02-30', 'nope', '2026-13', '2026-1-1', '']) {
    assert.equal(d.dateLabel(bad, 'en-US'), bad);
  }
  for (const bad of ['2026-13', 'nope', '2026-1', '']) {
    assert.equal(d.monthLabel(bad, 'en-US'), bad);
  }
});

test('display labels fall back to the input for an invalid locale tag', () => {
  assert.equal(d.dateLabel('2026-12-05', 'not_a_locale!!'), '2026-12-05');
  assert.equal(d.monthLabel('2026-12', 'not_a_locale!!'), '2026-12');
});
