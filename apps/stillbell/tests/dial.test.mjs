import test from 'node:test';
import assert from 'node:assert/strict';
import { BEADS, beadPositions, bellIsLate, litBeads } from '../src/dial.ts';

test('beads light in whole steps of progress and clamp to the dial', () => {
  assert.equal(litBeads(0), 0);
  assert.equal(litBeads(0.5), 30);
  assert.equal(litBeads(0.999), 59);
  assert.equal(litBeads(1), 60);
  assert.equal(litBeads(1.4), 60);
  assert.equal(litBeads(-1), 0);
  assert.equal(litBeads(NaN), 0);
  assert.equal(litBeads(Infinity), 0);
  assert.equal(BEADS, 60);
});

test('bead positions sit on the ring, starting at 12 o\'clock and running clockwise', () => {
  const pos = beadPositions(280, 12);
  assert.equal(pos.length, 60);
  assert.deepEqual(pos[0], { x: 140, y: 12 });
  assert.deepEqual(pos[15], { x: 268, y: 140 });
  assert.deepEqual(pos[30], { x: 140, y: 268 });
});

test('the end bell is late only after 10 seconds', () => {
  assert.equal(bellIsLate(1000, 11000), false);
  assert.equal(bellIsLate(1000, 11001), true);
});
