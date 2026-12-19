import assert from 'node:assert/strict';
import { test } from 'node:test';
import { counterSpoken } from '../src/domain/dashboard.ts';

test('tracked counter reads singular and plural', () => {
  assert.equal(counterSpoken('tracked', 1), '1 certification tracked');
  assert.equal(counterSpoken('tracked', 3), '3 certifications tracked');
  assert.equal(counterSpoken('tracked', 0), '0 certifications tracked');
});

test('attention counter reads singular and plural', () => {
  assert.equal(counterSpoken('attention', 1), '1 certification behind or short');
  assert.equal(counterSpoken('attention', 2), '2 certifications behind or short');
  assert.equal(counterSpoken('attention', 0), '0 certifications behind or short');
});

test('endingSoon counter reads singular and plural', () => {
  assert.equal(counterSpoken('endingSoon', 1), '1 cycle ending within 90 days');
  assert.equal(counterSpoken('endingSoon', 4), '4 cycles ending within 90 days');
  assert.equal(counterSpoken('endingSoon', 0), '0 cycles ending within 90 days');
});

test('no counter output contains a less-than-or-equal symbol', () => {
  const kinds = ['tracked', 'attention', 'endingSoon'];
  for (const kind of kinds) {
    for (const n of [0, 1, 2, 90]) {
      assert.ok(!counterSpoken(kind, n).includes('≤'));
    }
  }
});
