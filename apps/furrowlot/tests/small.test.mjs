import assert from 'node:assert/strict';
import { test } from 'node:test';
import { figureGrowth, isLargeText, textGrowth } from '../src/domain/growth.ts';
import { isStrayTap } from '../src/domain/tap.ts';

test('text follows the phone up to a limit that keeps the order of importance', () => {
  assert.ok(textGrowth(16) >= 2);
  assert.ok(figureGrowth(64) < figureGrowth(22));
  assert.ok(figureGrowth(64) >= 1.2);
  assert.equal(isLargeText(1.5), true);
  assert.equal(isLargeText(1.2), false);
});

test('the second half of a double tap does not reach the screen behind', () => {
  assert.equal(isStrayTap(1000, 1300), true);
  assert.equal(isStrayTap(1000, 1700), false);
  assert.equal(isStrayTap(1000, 900), false);
});
