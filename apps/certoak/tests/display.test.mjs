import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spokenDate, spokenRange } from '../src/domain/display.ts';

test('spokenDate writes real dates in words', () => {
  assert.equal(spokenDate('2026-12-04'), '4 December 2026');
  assert.equal(spokenDate('2028-02-29'), '29 February 2028');
  assert.equal(spokenDate('2026-01-01'), '1 January 2026');
});

test('spokenDate rejects impossible and malformed dates', () => {
  assert.throws(() => spokenDate('2027-02-29'), RangeError);
  assert.throws(() => spokenDate('2026-1-01'), RangeError);
});

test('spokenRange joins two spoken dates', () => {
  assert.equal(spokenRange('2025-01-01', '2027-12-31'), '1 January 2025 to 31 December 2027');
});
