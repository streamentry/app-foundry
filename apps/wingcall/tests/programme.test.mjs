import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropItem, moveItem, moveTo, putItem, splitNames } from '../src/domain/programme.ts';
import { blockHeight, dropIndex, shiftFor } from '../src/domain/drag.ts';
import { LIMITS } from '../src/domain/types.ts';
import { act, frozen, ids, pause } from './kit.mjs';

const four = frozen([act('a'), act('b'), pause('i'), act('c')]);

test('moving keeps everything else in order and changes nothing in place', () => {
  assert.equal(ids(moveTo(four, 0, 2)), 'b i a c');
  assert.equal(ids(moveTo(four, 3, 0)), 'c a b i');
  assert.equal(moveTo(four, 1, 1), four);
  assert.equal(moveTo(four, 0, 9), four);
  assert.equal(ids(moveItem(four, 'b', -1)), 'b a i c');
  assert.equal(moveItem(four, 'a', -1), four, 'nothing above the first');
  assert.equal(moveItem(four, 'c', 1), four);
  assert.equal(moveItem(four, 'ghost', 1), four);
});

test('putting in, replacing and taking out', () => {
  assert.equal(ids(putItem(four, act('n'))), 'a b i c n');
  assert.equal(ids(putItem(four, act('n'), 'b')), 'a b n i c');
  assert.equal(putItem(four, act('b', { piece: 'New' }))[1].piece, 'New');
  assert.equal(ids(dropItem(four, 'i')), 'a b c');
  const full = Array.from({ length: LIMITS.items }, (_, i) => act(`x${i}`));
  assert.equal(putItem(full, act('n')), null, 'full');
  assert.equal(putItem(full, act('x3', { piece: 'Z' }))[3].piece, 'Z', 'a change still fits');
});

test('names typed on one line become people, once each', () => {
  assert.deepEqual(splitNames(' Ada Sample ,Ben  Sample; ada sample\nCleo'), [
    'Ada Sample',
    'Ben Sample',
    'Cleo',
  ]);
  assert.deepEqual(splitNames(' , ;'), []);
  assert.deepEqual(splitNames('Ada & Ben'), ['Ada', 'Ben']);
  assert.deepEqual(splitNames('Anderson'), ['Anderson'], 'no cut inside a name');
});

test('a longer act is a taller block, up to the cap', () => {
  const h = [30, 60, 120, 300, 5000].map(blockHeight);
  assert.deepEqual(
    [...h].sort((a, b) => a - b),
    h,
  );
  assert.ok(h[0] >= 72 && h[2] > h[1] && h.at(-1) === 220);
});

test('where a dragged block lands: past the middle of a neighbour', () => {
  const heights = [100, 50, 200, 80];
  // The first block, dragged down. Its lower edge has to pass the middle of the next one.
  assert.equal(dropIndex(heights, 0, 0), 0);
  assert.equal(dropIndex(heights, 0, 24), 0);
  assert.equal(dropIndex(heights, 0, 26), 1);
  assert.equal(dropIndex(heights, 0, 151), 2);
  assert.equal(dropIndex(heights, 0, 9999), 3);
  assert.equal(dropIndex(heights, 3, -99), 3);
  assert.equal(dropIndex(heights, 3, -101), 2);
  assert.equal(dropIndex(heights, 3, -9999), 0);
});

test('the others make exactly the room the dragged block needs', () => {
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => shiftFor(i, 0, 2, 100)),
    [0, -100, -100, 0],
  );
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => shiftFor(i, 3, 1, 80)),
    [0, 80, 80, 0],
  );
});
