import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joinedStrips, perStrip, stripsFor } from '../src/core/strips.ts';

test('sub-cuts per strip and strips for a count', () => {
  // 42 in = 672. 6 7/8 in = 110: 6 fit (41 1/4 in). 60 squares need 10 strips, 61 need 11.
  assert.equal(perStrip(672, 110), 6);
  assert.equal(stripsFor(60, 110, 672), 10);
  assert.equal(stripsFor(61, 110, 672), 11);
  assert.equal(stripsFor(0, 110, 672), 0);
});

test('a piece exactly as long as the fabric is wide still fits once', () => {
  assert.equal(perStrip(672, 672), 1);
});

test('a piece longer than the fabric is wide is refused, not counted as zero', () => {
  assert.throws(() => stripsFor(1, 673, 672), RangeError);
});

test('long pieces are joined, and every join costs cloth', () => {
  // 252 in from 42 in strips joined with 1/4 in seams: 6 strips give 6 x 42 - 5 x 1/2 = 249 1/2 in, too short.
  // 7 strips give 294 - 3 = 291 in.
  assert.equal(joinedStrips(252 * 16, 672, 8), 7);
  assert.equal(joinedStrips(249 * 16 + 8, 672, 8), 6);
  assert.equal(joinedStrips(249 * 16 + 9, 672, 8), 7);
  assert.equal(joinedStrips(1, 672, 8), 1);
  assert.equal(joinedStrips(0, 672, 8), 0);
});
