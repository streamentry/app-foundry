import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gapText, serviceGaps, wholeMonths } from '../src/domain/cadence.ts';
import { entry } from './fixtures.mjs';

test('the oldest entry has no gap', () => {
  const gaps = serviceGaps([entry('e1', 'i1', '2026-01-10', 100), entry('e2', 'i1', '2026-02-09', 110)]);
  assert.equal(gaps.has('e1'), false);
  assert.ok(gaps.has('e2'));
});

test('thirty days apart with hours', () => {
  const gaps = serviceGaps([entry('e1', 'i1', '2026-01-10', 100), entry('e2', 'i1', '2026-02-09', 115)]);
  assert.deepEqual(gaps.get('e2'), { days: 30, tenths: 150, months: 0 });
  assert.equal(gapText(gaps.get('e2')), '+30 days · +15.0 h');
});

test('over sixty days reads in months', () => {
  const gaps = serviceGaps([entry('e1', 'i1', '2025-01-10', null), entry('e2', 'i1', '2026-01-10', null)]);
  const gap = gaps.get('e2');
  assert.deepEqual(gap, { days: 365, tenths: null, months: 12 });
  assert.equal(gapText(gap), '+12 months');
});

test('a single month reads in the singular', () => {
  assert.equal(gapText({ days: 61, tenths: null, months: 1 }), '+1 month');
});

test('one day reads in the singular', () => {
  assert.equal(gapText({ days: 1, tenths: null, months: 0 }), '+1 day');
});

test('missing hours on either service leaves no hours part', () => {
  const gaps = serviceGaps([entry('e1', 'i1', '2026-01-10', null), entry('e2', 'i1', '2026-02-09', 115)]);
  assert.equal(gaps.get('e2').tenths, null);
  assert.equal(gapText(gaps.get('e2')), '+30 days');
});

test('a meter reset on the later entry leaves no hours part', () => {
  const gaps = serviceGaps([
    entry('e1', 'i1', '2026-01-10', 100),
    entry('e2', 'i1', '2026-02-09', 5, { meterReset: true }),
  ]);
  assert.equal(gaps.get('e2').tenths, null);
  assert.equal(gapText(gaps.get('e2')), '+30 days');
});

test('hours that go backwards leave no hours part', () => {
  const gaps = serviceGaps([
    entry('e1', 'i1', '2026-01-10', 100),
    { ...entry('e2', 'i1', '2026-02-09', 50), tenths: 50 },
    { ...entry('e3', 'i1', '2026-03-10', 10), tenths: 40 },
  ]);
  assert.equal(gaps.get('e2').tenths, null);
  assert.equal(gaps.get('e3').tenths, null);
});

test('two services on the same day read as same day', () => {
  const gaps = serviceGaps([entry('e1', 'i1', '2026-01-10', null), entry('e2', 'i1', '2026-01-10', null)]);
  assert.equal(gapText(gaps.get('e2')), 'Same day');
});

test('each entry is compared with the next-older entry, regardless of input order', () => {
  const gaps = serviceGaps([
    entry('e3', 'i1', '2026-03-10', null),
    entry('e1', 'i1', '2026-01-10', null),
    entry('e2', 'i1', '2026-02-09', null),
  ]);
  assert.equal(gaps.get('e2').days, 30);
  assert.equal(gaps.get('e3').days, 29);
  assert.equal(gaps.has('e1'), false);
});

test('wholeMonths counts complete calendar months', () => {
  assert.equal(wholeMonths('2026-01-15', '2026-03-14'), 1);
  assert.equal(wholeMonths('2026-01-15', '2026-03-15'), 2);
  assert.equal(wholeMonths('2026-01-31', '2026-02-28'), 0);
  assert.equal(wholeMonths('2026-03-10', '2026-01-10'), 0);
});

test('the input array is not mutated', () => {
  const input = [entry('e2', 'i1', '2026-02-09', 115), entry('e1', 'i1', '2026-01-10', 100)];
  const snapshot = input.map((e) => e.id);
  serviceGaps(input);
  assert.deepEqual(input.map((e) => e.id), snapshot);
});
