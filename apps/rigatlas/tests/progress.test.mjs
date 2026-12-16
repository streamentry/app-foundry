import assert from 'node:assert/strict';
import { test } from 'node:test';
import { usedFraction } from '../src/domain/progress.ts';

test('no bar for unscheduled lines or missing fractions', () => {
  assert.equal(usedFraction({ status: 'unscheduled', fraction: null }), null);
  assert.equal(usedFraction({ status: 'unscheduled', fraction: 0.5 }), null);
  assert.equal(usedFraction({ status: 'ok', fraction: null }), null);
  assert.equal(usedFraction({ status: 'ok', fraction: NaN }), null);
});

test('used fraction follows remaining fraction and clamps to 0..1', () => {
  assert.equal(usedFraction({ status: 'ok', fraction: 1 }), 0);
  assert.equal(usedFraction({ status: 'ok', fraction: 0.5 }), 0.5);
  assert.equal(usedFraction({ status: 'soon', fraction: 0 }), 1);
  assert.equal(usedFraction({ status: 'overdue', fraction: -0.3 }), 1);
  assert.equal(usedFraction({ status: 'ok', fraction: 1.4 }), 0);
});
