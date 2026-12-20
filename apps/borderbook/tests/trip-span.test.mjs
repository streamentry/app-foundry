import test from 'node:test';
import assert from 'node:assert/strict';
import { tripSpanText } from '../src/domain/trips.ts';

const TODAY = '2027-06-01';

test('a same-day closed trip says entry and exit are one day', () => {
  assert.equal(tripSpanText({ entry: '2027-01-05', exit: '2027-01-05', planned: false }, TODAY), '1 calendar day: entry and exit on the same date');
});

test('a closed trip counts both end days', () => {
  assert.equal(tripSpanText({ entry: '2027-01-01', exit: '2027-01-03', planned: false }, TODAY), '3 calendar days, entry and exit dates included');
});

test('an open trip counts through today', () => {
  assert.equal(tripSpanText({ entry: '2027-01-01', exit: null, planned: false }, '2027-01-05'), '5 days so far, through today');
});

test('an open trip on its first day reads in the singular', () => {
  assert.equal(tripSpanText({ entry: '2027-01-05', exit: null, planned: false }, '2027-01-05'), '1 day so far, through today');
});

test('an open trip that has not started has no span', () => {
  assert.equal(tripSpanText({ entry: '2027-02-01', exit: null, planned: false }, '2027-01-05'), null);
});

test('an exit before the entry has no span', () => {
  assert.equal(tripSpanText({ entry: '2027-01-05', exit: '2027-01-04', planned: false }, TODAY), null);
});

test('a planned trip with both dates uses the closed-trip wording', () => {
  assert.equal(tripSpanText({ entry: '2027-02-01', exit: '2027-02-07', planned: true }, TODAY), '7 calendar days, entry and exit dates included');
});

test('a span across the 2028 leap day counts 29 February', () => {
  assert.equal(tripSpanText({ entry: '2028-02-28', exit: '2028-03-01', planned: false }, TODAY), '3 calendar days, entry and exit dates included');
});
