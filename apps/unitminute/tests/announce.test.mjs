import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

test('a timed start is announced as timing that code', () => {
  assert.equal(d.announceStart('97110', true), 'Timing 97110');
});

test('an untimed start says it counts once', () => {
  assert.equal(d.announceStart('97010', false), '97010 added, counts once');
});

test('pausing is announced in plain words', () => {
  assert.equal(d.announcePaused(), 'Timer paused');
});

test('finishing announces minutes and units with singular forms', () => {
  assert.equal(d.announceFinished(44, 3), 'Session finished. 44 minutes, 3 units');
  assert.equal(d.announceFinished(1, 1), 'Session finished. 1 minute, 1 unit');
  assert.equal(d.announceFinished(0, 0), 'Session finished. 0 minutes, 0 units');
});

test('a unit reached is announced with its number and the minutes timed', () => {
  assert.equal(d.announceUnitReached(2, 23), 'Unit 2 reached at 23 minutes');
  assert.equal(d.announceUnitReached(1, 8), 'Unit 1 reached at 8 minutes');
  assert.equal(d.announceUnitReached(1, 1), 'Unit 1 reached at 1 minute');
});
