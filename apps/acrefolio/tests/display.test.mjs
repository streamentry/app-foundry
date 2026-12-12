import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dueProgress, spokenDate } from '../src/domain/display.ts';

test('spokenDate reads dates in full English', () => {
  assert.equal(spokenDate('2029-12-04'), '4 December 2029');
  assert.equal(spokenDate('2026-01-31'), '31 January 2026');
  assert.throws(() => spokenDate('2026-02-30'), RangeError);
});

test('dueProgress is null without both dates or a positive interval', () => {
  assert.equal(dueProgress(null, '2026-01-11', '2026-01-06'), null);
  assert.equal(dueProgress('2026-01-01', null, '2026-01-06'), null);
  assert.equal(dueProgress('2026-01-01', '2026-01-01', '2026-01-01'), null);
});

test('dueProgress is the elapsed fraction, clamped to 0 to 1', () => {
  assert.equal(dueProgress('2026-01-01', '2026-01-11', '2026-01-06'), 0.5);
  assert.equal(dueProgress('2026-01-01', '2026-01-11', '2025-12-25'), 0);
  assert.equal(dueProgress('2026-01-01', '2026-01-11', '2026-02-01'), 1);
});
