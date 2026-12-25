import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stacks, textLimit } from '../src/core/scale.ts';

test('body text at least doubles and big figures stop before one fills the screen', () => {
  for (const size of [14, 17, 20]) assert.ok(textLimit(size) >= 2, String(size));
  assert.ok(28 * textLimit(28) <= 56 && textLimit(28) >= 1.5);
  assert.ok(34 * textLimit(34) <= 56 && textLimit(34) >= 1.5);
  // Small print never outgrows a title.
  assert.ok(14 * textLimit(14) <= 34 * textLimit(34));
});

test('rows stack from one and a half times the normal size', () => {
  assert.deepEqual([1, 1.49, 1.5, 3].map(stacks), [false, false, true, true]);
});
