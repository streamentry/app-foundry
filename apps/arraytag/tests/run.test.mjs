import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  landNext,
  nextPlace,
  runLeft,
  skipNext,
  startRun,
  takeBack,
  walk,
} from '../src/model/run.ts';
import { clearSerial, switchSpot } from '../src/model/job.ts';
import { at, batch, must, NOW, put, roof, spot } from './kit.mjs';

const way = (pattern, right = true, down = true) => ({ pattern, right, down });
const trace = (map, from, w) =>
  walk(must(startRun(roof(map), 'S', from, w, NOW)).faces[0])
    .map(({ row, col }) => `${row}${col}`)
    .join(' ');

test('rows: left to right, every row from the same side', () => {
  assert.equal(trace('xxx xxx', at(0, 0), way('rows')), '00 01 02 10 11 12');
  assert.equal(trace('xxx xxx', at(0, 1), way('rows')), '01 02 10 11 12');
  assert.equal(trace('xxx xxx', at(1, 2), way('rows', false, false)), '12 11 10 02 01 00');
});

test('back and forth: each row starts where the last one ended', () => {
  assert.equal(trace('xxx xxx xxx', at(0, 0), way('snake')), '00 01 02 12 11 10 20 21 22');
  assert.equal(trace('xxx xxx', at(1, 0), way('snake', true, false)), '10 11 12 02 01 00');
});

test('columns: down one, then the next', () => {
  assert.equal(trace('xx xx xx', at(0, 0), way('columns')), '00 10 20 01 11 21');
  assert.equal(trace('xx xx xx', at(1, 1), way('columns', false, false)), '11 01 20 10 00');
});

test('places without a module are walked around', () => {
  assert.equal(trace('x.x xxx .x.', at(0, 0), way('rows')), '00 02 10 11 12 21');
  assert.equal(trace('x.x .xx xx.', at(0, 0), way('snake')), '00 02 12 11 20 21');
  assert.equal(trace('.x x. xx', at(0, 0), way('columns')), '10 20 01 21');
});

test('back and forth over a row with no modules at all: the walk turns at the next real row', () => {
  assert.equal(trace('xxx ... xxx', at(0, 0), way('snake')), '00 01 02 22 21 20');
});

test('a run lands serials one after the other and ends', () => {
  let job = must(startRun(roof('x.x xx.'), 'S', at(0, 0), way('snake'), NOW));
  const landed = [];
  for (let n = 1; n <= 4; n += 1) {
    const r = landNext(job, 'S', batch(n), NOW);
    job = must(r);
    landed.push(`${r.step.place.row}${r.step.place.col}`);
  }
  assert.deepEqual(landed, ['00', '02', '11', '10']);
  assert.equal(nextPlace(job.faces[0]), null);
  assert.equal(landNext(job, 'S', batch(5), NOW).why, 'run-over');
});

test('a run steps over places that are already mapped and never writes over them', () => {
  let job = put(roof('xxxx'), 0, 1, 'KEEP0001');
  job = must(startRun(job, 'S', at(0, 0), way('rows'), NOW));
  job = must(landNext(job, 'S', batch(1), NOW));
  assert.deepEqual(nextPlace(job.faces[0]), at(0, 2));
  job = must(landNext(job, 'S', batch(2), NOW));
  assert.equal(spot(job, 0, 1).serial, 'KEEP0001');
});

test('a label that cannot be read is skipped, and undo brings the place back', () => {
  let job = must(startRun(roof('xxx'), 'S', at(0, 0), way('rows'), NOW));
  const skip = skipNext(job, 'S', NOW);
  job = must(skip);
  assert.deepEqual(nextPlace(job.faces[0]), at(0, 1));
  assert.equal(runLeft(job.faces[0]), 2);
  job = must(takeBack(job, skip.step, NOW));
  assert.deepEqual(nextPlace(job.faces[0]), at(0, 0));
});

test('undo takes back the last serial only while it is still there', () => {
  let job = must(startRun(roof('xxx'), 'S', at(0, 0), way('rows'), NOW));
  const first = landNext(job, 'S', batch(1), NOW);
  job = must(takeBack(must(first), first.step, NOW));
  assert.equal(spot(job, 0, 0).serial, '');
  assert.deepEqual(nextPlace(job.faces[0]), at(0, 0));
  const changed = put(must(first), 0, 0, 'OTHER001');
  assert.equal(takeBack(changed, first.step, NOW).why, 'moved-on');
});

test('switching a place off or emptying one while a run is on moves the next place', () => {
  let job = must(startRun(roof('xxx'), 'S', at(0, 0), way('rows'), NOW));
  job = must(switchSpot(job, 'S', at(0, 0), NOW));
  assert.deepEqual(nextPlace(job.faces[0]), at(0, 1));
  job = must(landNext(job, 'S', batch(1), NOW));
  job = must(landNext(job, 'S', batch(2), NOW));
  job = must(clearSerial(job, 'S', at(0, 1), NOW));
  assert.deepEqual(nextPlace(job.faces[0]), at(0, 1));
});

test('every module is met exactly once from a corner, on any shape and any way', () => {
  let seed = 7;
  const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let round = 0; round < 300; round += 1) {
    const rows = 1 + Math.floor(chance() * 6);
    const cols = 1 + Math.floor(chance() * 6);
    const map = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => (chance() < 0.35 ? '.' : 'x')).join(''),
    ).join(' ');
    const w = way(['rows', 'snake', 'columns'][round % 3], chance() < 0.5, chance() < 0.5);
    const corner = at(w.down ? 0 : rows - 1, w.right ? 0 : cols - 1);
    const met = trace(map, corner, w).split(' ').filter(Boolean);
    assert.equal(new Set(met).size, met.length, `${map} met twice`);
    assert.equal(met.length, [...map].filter((c) => c === 'x').length, `${map} ${w.pattern}`);
  }
});
