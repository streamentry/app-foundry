import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evenSizes, splitsEvenly } from '../src/core/block.ts';

const cell = (kind, fabrics) => ({ kind, fabrics, turn: 0 });
const block = (size, per, kind, fabrics) => ({
  size,
  per,
  cells: Array.from({ length: per * per }, () => cell(kind, fabrics)),
});

test('a block must split into pieces a ruler can show', () => {
  // 9 in nine-patch: 3 in patches. 10 in nine-patch: 3 1/3 in patches, which no ruler has.
  assert.equal(splitsEvenly(block(144, 1, 'nine', ['a', 'b']), 'in'), true);
  assert.equal(splitsEvenly(block(160, 1, 'nine', ['a', 'b']), 'in'), false);
  // 10 in block, 4 cells across = 2 1/2 in cells; three rails would be 5/6 in.
  assert.equal(splitsEvenly(block(160, 4, 'square', ['a']), 'in'), true);
  assert.equal(splitsEvenly(block(160, 4, 'rails', ['a', 'b', 'c']), 'in'), false);
  // 8 1/2 in with 4 cells is 2 1/8 in, fine; a four-patch in it is 1 1/16 in, finer than eighths.
  assert.equal(splitsEvenly(block(136, 4, 'square', ['a']), 'in'), true);
  assert.equal(splitsEvenly(block(136, 4, 'four', ['a', 'b']), 'in'), false);
  // 30 cm, 2 cells, geese 7.5 cm high.
  assert.equal(splitsEvenly(block(300, 2, 'geese', ['a', 'b']), 'cm'), true);
});

test('the nearest sizes that do split are offered, smaller and larger', () => {
  // One nine-patch needs a multiple of 3/8 in; the stepper moves in 1/2 in, so 1 1/2 in steps: 9 and 10 1/2.
  assert.deepEqual(evenSizes(block(160, 1, 'nine', ['a', 'b']), 'in'), [144, 168]);
  // Mixed block: 2 cells, nine-patch and four-patch. Cells must divide by 3 and 2.
  const mixed = {
    size: 160,
    per: 2,
    cells: [
      cell('nine', ['a', 'b']),
      cell('four', ['a', 'b']),
      cell('square', ['a']),
      cell('square', ['a']),
    ],
  };
  for (const size of evenSizes(mixed, 'in')) assert.ok(splitsEvenly({ ...mixed, size }, 'in'));
  // At the edge of the range only one side exists.
  assert.deepEqual(evenSizes(block(48, 1, 'nine', ['a', 'b']), 'in'), [48]);
});
