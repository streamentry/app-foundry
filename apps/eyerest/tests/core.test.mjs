import test from 'node:test';
import assert from 'node:assert/strict';
import { run, initial } from '../src/core.ts';
import { clock } from '../src/time.ts';
test('rest credit requires full time and confirmation once', () => {
  const r = run(initial, 100, 'rest');
  assert.equal(run(r, 20099, 'done'), r);
  const saved = run(r, 20100, 'done');
  assert.deepEqual(saved.history, [20100]);
  assert.equal(run(saved, 2000000, 'done'), saved);
  assert.equal(clock(saved.end - 20100), '20:00');
});
test('pause preserves remainder and delay starts a new deadline', () => {
  const p = run(run(initial, 100, 'start'), 60100, 'pause');
  assert.equal(run(p, 500000, 'resume').end, 1640000);
  assert.equal(run(p, 500000, 'delay').end, 620000);
});
