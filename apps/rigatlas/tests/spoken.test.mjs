import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spokenDate, spokenText } from '../src/domain/spoken.ts';

test('spokenDate reads a valid ISO date as words', () => {
  assert.equal(spokenDate('2027-12-04'), '4 December 2027');
});

test('spokenDate leaves invalid or non-ISO keys unchanged', () => {
  assert.equal(spokenDate('2026-13-01'), '2026-13-01');
  assert.equal(spokenDate('2026-12-32'), '2026-12-32');
  assert.equal(spokenDate('soon'), 'soon');
});

test('spokenText rewrites every ISO date in a sentence', () => {
  assert.equal(
    spokenText('Logged 2026-12-01, next 2027-01-15'),
    'Logged 1 December 2026, next 15 January 2027',
  );
});

test('spokenText keeps the relative-date suffix and reads the date', () => {
  assert.equal(spokenText('2027-12-04 · in 30 days'), '4 December 2027 · in 30 days');
});

test('spokenText reads mi and km only after a digit', () => {
  assert.equal(spokenText('At 47,000 mi · 500 mi to go'), 'At 47,000 miles · 500 miles to go');
  assert.equal(spokenText('Trip 120 km'), 'Trip 120 kilometres');
  assert.equal(spokenText('Mileage mi'), 'Mileage mi');
});

test('spokenText reads generator and engine hours before generic hours', () => {
  assert.equal(spokenText('150 gen hrs'), '150 generator hours');
  assert.equal(spokenText('12 eng hrs'), '12 engine hours');
  assert.equal(spokenText('400 hrs'), '400 hours');
});

test('spokenText leaves text without these tokens untouched', () => {
  assert.equal(spokenText('No reading yet'), 'No reading yet');
  assert.equal(spokenText('soon'), 'soon');
});
