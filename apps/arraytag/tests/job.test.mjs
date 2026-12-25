import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addFace,
  addStrand,
  clearSerial,
  editFace,
  placeSerial,
  removeFace,
  removeStrand,
  sizeFace,
  swapModule,
  switchSpot,
  takeSwapBack,
  wire,
  wireOn,
  whereIn,
} from '../src/model/job.ts';
import { at, batch, mapped, must, NOW, put, roof, spot, string } from './kit.mjs';

const path = (job, id) => job.strands.find((s) => s.id === id).path.join(' ');
const swap = (job, fresh, over = {}) =>
  swapModule(
    job,
    'S',
    at(0, 0),
    { fresh, reason: 'fault', day: '2026-12-25', note: '', ...over },
    NOW,
  );

test('changing one place leaves the job it came from alone', () => {
  const before = roof('xx');
  const after = put(before, 0, 0, 'JKM240001');
  assert.equal(spot(before, 0, 0).serial, '');
  assert.equal(spot(after, 0, 0).serial, 'JKM240001');
});

test('a place with a serial cannot be switched off, and no serial goes where no module is', () => {
  assert.equal(
    switchSpot(put(roof('xx'), 0, 0, 'JKM240001'), 'S', at(0, 0), NOW).why,
    'holds-serial',
  );
  assert.equal(placeSerial(roof('.x'), 'S', at(0, 0), 'JKM240001', NOW).why, 'no-module');
  assert.equal(placeSerial(roof('.x'), 'S', at(4, 0), 'JKM240001', NOW).why, 'gone');
});

test('a place that is switched off leaves its string', () => {
  let job = string(roof('xxx'), 'A');
  for (const c of [0, 1, 2]) job = must(wire(job, 'A', `S/0/${c}`, NOW));
  job = must(switchSpot(job, 'S', at(0, 1), NOW));
  assert.equal(path(job, 'A'), 'S/0/0 S/0/2');
});

test('a face grows and shrinks around what is on it', () => {
  let job = put(roof('xx x.'), 1, 0, 'JKM240001');
  job = must(sizeFace(job, 'S', 3, 3, NOW));
  assert.equal(spot(job, 1, 0).serial, 'JKM240001');
  assert.equal(spot(job, 1, 1).off, true);
  assert.equal(spot(job, 1, 2).off, false);
  assert.equal(sizeFace(job, 'S', 1, 3, NOW).why, 'holds-serial');
  assert.equal(sizeFace(job, 'S', 0, 3, NOW).why, 'size');
  assert.equal(sizeFace(job, 'S', 3, 31, NOW).why, 'size');
  job = must(wire(string(job, 'A'), 'A', 'S/2/2', NOW));
  job = must(sizeFace(job, 'S', 2, 2, NOW));
  assert.equal(path(job, 'A'), '');
});

test('names of faces and labels of strings are not used twice', () => {
  const job = string(roof('x'), 'A');
  const size = { rows: 1, cols: 1, lay: 'portrait' };
  assert.equal(addFace(job, { id: 'x', name: ' south ', ...size }, NOW).why, 'same-name');
  assert.equal(editFace(job, 'S', { name: '  ' }, NOW).why, 'no-name');
  assert.equal(addStrand(job, { id: 'B', label: 'a', planned: null }, NOW).why, 'same-name');
});

test('tapping modules in order gives them their position; the same tap takes them out', () => {
  let job = string(string(roof('xxx'), 'A'), 'B');
  for (const c of [2, 1, 0]) job = must(wire(job, 'A', `S/0/${c}`, NOW));
  assert.deepEqual(whereIn(job, 'S/0/0'), { strand: job.strands[0], pos: 3 });
  job = must(wire(job, 'A', 'S/0/1', NOW));
  assert.equal(whereIn(job, 'S/0/0').pos, 2);
  job = must(wire(job, 'B', 'S/0/2', NOW));
  assert.equal(path(job, 'A'), 'S/0/0');
  assert.equal(path(job, 'B'), 'S/0/2');
  assert.equal(wire(roof('.x'), 'A', 'S/0/0', NOW).why, 'gone');
});

test('a string is run on to its planned count, past modules of other strings', () => {
  const way = { pattern: 'snake', right: true, down: true };
  let job = string(string(roof('xxx x.x'), 'A', 4), 'B');
  job = must(wire(job, 'B', 'S/0/2', NOW));
  assert.equal(wireOn(job, 'A', 'S', way, NOW).why, 'no-start');
  job = must(wire(job, 'A', 'S/0/0', NOW));
  job = must(wireOn(job, 'A', 'S', way, NOW));
  assert.equal(path(job, 'A'), 'S/0/0 S/0/1 S/1/2 S/1/0');
  assert.equal(wireOn(job, 'A', 'S', way, NOW).why, 'nothing-left');
});

test('running on keeps the direction of the walk in the second row', () => {
  const way = { pattern: 'snake', right: true, down: true };
  let job = string(roof('xxx xxx'), 'A', 6);
  for (const k of ['S/0/0', 'S/0/1', 'S/0/2', 'S/1/2']) job = must(wire(job, 'A', k, NOW));
  job = must(wireOn(job, 'A', 'S', way, NOW));
  assert.equal(path(job, 'A'), 'S/0/0 S/0/1 S/0/2 S/1/2 S/1/1 S/1/0');
});

test('a swap keeps the old serial with its day and reason', () => {
  let job = must(swap(mapped('xx'), 'NEW000000001', { note: 'glass cracked' }));
  assert.equal(spot(job, 0, 0).serial, 'NEW000000001');
  assert.deepEqual(spot(job, 0, 0).swaps, [
    {
      day: '2026-12-25',
      old: batch(1),
      fresh: 'NEW000000001',
      reason: 'fault',
      note: 'glass cracked',
    },
  ]);
  job = must(swap(job, 'NEW000000002'));
  assert.equal(spot(job, 0, 0).swaps.length, 2);
  job = must(takeSwapBack(job, 'S', at(0, 0), NOW));
  assert.equal(spot(job, 0, 0).serial, 'NEW000000001');
  assert.equal(swap(job, 'NEW000000001').why, 'same-serial');
  assert.equal(swap(roof('x'), 'NEW000000001').why, 'no-serial');
});

test('correcting a typing mistake after a swap keeps the history joined up', () => {
  let job = must(swap(mapped('xx'), 'NEW000000001'));
  job = put(job, 0, 0, 'NEW000000007');
  assert.equal(spot(job, 0, 0).swaps[0].fresh, 'NEW000000007');
  assert.equal(clearSerial(job, 'S', at(0, 0), NOW).why, 'has-history');
});

test('removing a face or a string takes its links with it', () => {
  let job = must(
    addFace(
      string(roof('xx'), 'A'),
      { id: 'E', name: 'East', rows: 1, cols: 1, lay: 'landscape' },
      NOW,
    ),
  );
  for (const k of ['S/0/0', 'E/0/0', 'S/0/1']) job = must(wire(job, 'A', k, NOW));
  job = must(removeFace(job, 'S', NOW));
  assert.equal(path(job, 'A'), 'E/0/0');
  assert.equal(must(removeStrand(job, 'A', NOW)).strands.length, 0);
});
