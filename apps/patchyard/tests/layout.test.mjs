import assert from 'node:assert/strict';
import { test } from 'node:test';
import { layOut } from '../src/core/layout.ts';

const IN = 16;
const target = (width, height) => ({ kind: 'target', width: width * IN, height: height * IN });

test('60 x 72 in from 12 in blocks is exactly 5 by 6', () => {
  assert.deepEqual(layOut(target(60, 72), 12 * IN, 0, 0), {
    across: 5,
    down: 6,
    innerWidth: 960,
    innerHeight: 1152,
    width: 960,
    height: 1152,
    overWidth: 0,
    overHeight: 0,
  });
});

test('sashing between blocks and a border on all sides are part of the finished size', () => {
  // 9 in blocks, 2 in sashing, 4 in border, target 60 x 72.
  // Across: (60 - 8 + 2) / 11 = 4.9 -> 5. Down: (72 - 8 + 2) / 11 = 6.
  // Width: 5 x 9 + 4 x 2 = 53, + 8 = 61. Height: 6 x 9 + 5 x 2 = 64, + 8 = 72.
  const g = layOut(target(60, 72), 9 * IN, 2 * IN, 4 * IN);
  assert.deepEqual([g.across, g.down], [5, 6]);
  assert.deepEqual(
    [g.innerWidth, g.innerHeight, g.width, g.height],
    [53 * IN, 64 * IN, 61 * IN, 72 * IN],
  );
  assert.deepEqual([g.overWidth, g.overHeight], [IN, 0]);
});

test('the nearest whole number of blocks is used; an exact half goes up', () => {
  assert.equal(layOut(target(64, 60), 10 * IN, 0, 0).across, 6); // 6.4
  assert.equal(layOut(target(65, 60), 10 * IN, 0, 0).across, 7); // 6.5
  assert.equal(layOut(target(64, 60), 10 * IN, 0, 0).overWidth, -4 * IN);
});

test('there is one sash fewer than blocks when counting how many fit', () => {
  // 10 in blocks, 2 in sashing, 64 in wide. Six blocks are 70 in, five are 58 in: both 6 in away, and a half goes up.
  assert.equal(layOut(target(64, 60), 10 * IN, 2 * IN, 0).across, 6);
  assert.equal(layOut(target(63, 60), 10 * IN, 2 * IN, 0).across, 5);
});

test('there is always at least one block, even when the border is wider than the quilt', () => {
  assert.equal(layOut(target(12, 12), 10 * IN, 0, 8 * IN).across, 1);
});

test('a fixed grid has no target to miss', () => {
  const g = layOut({ kind: 'grid', across: 3, down: 4 }, 300, 50, 100);
  assert.deepEqual(
    [g.width, g.height, g.overWidth, g.overHeight],
    [3 * 300 + 100 + 200, 4 * 300 + 150 + 200, null, null],
  );
});
