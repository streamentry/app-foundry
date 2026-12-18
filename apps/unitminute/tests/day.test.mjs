import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { finishedSession, tiedSession } from './fixtures.mjs';

test('an empty day is all zeros', () => {
  assert.deepEqual(d.daySummary([], 0), { sessions: 0, timedMinutes: 0, units: 0, awaitingTie: 0 });
});

test('two resolved sessions add their minutes and units', () => {
  const s = finishedSession();
  assert.deepEqual(d.daySummary([s, { ...s, id: 's9' }], 0), { sessions: 2, timedMinutes: 88, units: 6, awaitingTie: 0 });
});

test('a session waiting on a tie choice counts its minutes but not its units', () => {
  const resolved = finishedSession();
  const tied = tiedSession();
  assert.equal(d.sessionUnits(tied, 0).resolved, false);
  assert.deepEqual(d.daySummary([resolved, tied], 0), { sessions: 2, timedMinutes: 74, units: 3, awaitingTie: 1 });
});
