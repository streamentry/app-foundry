import test from 'node:test';
import assert from 'node:assert/strict';
import { isStrayTap } from '../src/domain/tap.ts';

test('the second half of a double tap on Save does not press the button under the sheet', () => {
  assert.equal(isStrayTap(1000, 1000), true);
  assert.equal(isStrayTap(1000, 1350), true);
});
test('a deliberate tap after the sheet has closed works', () => {
  assert.equal(isStrayTap(1000, 1700), false);
  assert.equal(isStrayTap(0, 1_000_000), false);
});
test('a clock set back never blocks the button', () => {
  assert.equal(isStrayTap(10_000, 4_000), false);
});
