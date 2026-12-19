import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, move, minutes } from '../src/core.ts';
const start = new Date(2026, 10, 15, 10).getTime();
test('caps unattended time, switches only on explicit action', () => {
  const d = move(initial, start, 'Sit'),
    t = start + 3600000;
  assert.equal(minutes(d, t, 'Sit'), 30);
  assert.equal(minutes(d, t, 'Stand'), 0);
  assert.equal(minutes(move(d, t, 'Stand'), t + 60000, 'Stand'), 1);
});
test('excludes meetings and yesterday', () => {
  const midnight = new Date(2026, 10, 15).getTime();
  const d = move(initial, midnight - 60000, 'Stand');
  const p = move(d, midnight + 60000, 'Pause');
  const r = move(p, start, 'Resume');
  assert.equal(minutes(r, start + 120000, 'Stand'), 3);
  assert.equal(r.end - start, 13 * 60000);
});
