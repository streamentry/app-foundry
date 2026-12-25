/** When a review may be asked for: what counts as a finished task here, and the shared policy on top of it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as policy from '../../../packages/review-request/src/core.ts';
import { momentOf } from '../src/domain/days.ts';
import { mayAsk, paperCounts, runCounts } from '../src/domain/milestone.ts';
import { finish, skip, start } from '../src/domain/run.ts';
import { DAY, HOUSE, act, recital } from './kit.mjs';

const ZERO = momentOf(DAY, 900);
const three = (over) => recital([act('a'), act('b'), act('c')], over);
function through(r) {
  const steps = [r];
  for (let i = 0; i < r.items.length; i += 1) {
    steps.push(start(steps.at(-1), HOUSE, ZERO + i * 200_000));
    steps.push(finish(steps.at(-1), ZERO + i * 200_000 + 180_000));
  }
  return steps;
}

test('a run counts once, at its end', () => {
  const steps = through(three());
  const counts = steps.slice(1).map((s, i) => runCounts(steps[i], s));
  assert.deepEqual(counts, [false, false, false, false, false, true]);
  assert.equal(runCounts(steps.at(-1), { ...steps.at(-1), name: 'New' }), false);
});

test('not the sample, not a handful of acts, not a run that was all skipped', () => {
  const last = (r) => runCounts(...through(r).slice(-2));
  assert.equal(last(three({ sample: true })), false);
  assert.equal(last(recital([act('a'), act('b')])), false);
  let r = three();
  for (let i = 0; i < 2; i += 1) r = skip(r, HOUSE, ZERO);
  assert.equal(runCounts(r, skip(r, HOUSE, ZERO)), false);
});

test('a programme or call sheet of a real recital counts, a table or a text does not', () => {
  assert.equal(paperCounts(three(), 'programme'), true);
  assert.equal(paperCounts(three(), 'call-sheet'), true);
  assert.equal(paperCounts(three(), 'csv'), false);
  assert.equal(paperCounts(three(), 'text'), false);
  assert.equal(paperCounts(three({ sample: true }), 'programme'), false);
  assert.equal(paperCounts(recital([act('a')]), 'programme'), false);
});

test('never on the day of a recital, and never while one runs', () => {
  assert.equal(mayAsk([three()], ZERO), false);
  assert.equal(mayAsk([three()], ZERO + 86_400_000), true);
  const [, on] = through(three());
  assert.equal(mayAsk([on], ZERO + 86_400_000), false);
  assert.equal(mayAsk([], ZERO), true);
});

test('the shared policy: three tasks on three days, once per version and per 120 days', () => {
  const day = 86_400_000;
  let s = policy.EMPTY_REVIEW_STATE;
  for (let i = 0; i < 3; i += 1) s = policy.recordCompletion(s, ZERO + i);
  assert.equal(policy.reviewDue(s, '1.0.0', ZERO + 9), false, 'all on one day');
  for (const d of [1, 2]) s = policy.recordCompletion(s, ZERO + d * day);
  assert.equal(policy.reviewDue(s, '1.0.0', ZERO + 2 * day), true);
  s = policy.reserveAttempt(s, '1.0.0', ZERO + 2 * day);
  s = policy.recordCompletion(s, ZERO + 3 * day);
  assert.equal(policy.reviewDue(s, '1.0.1', ZERO + 3 * day), false);
  s = policy.recordCompletion(s, ZERO + 130 * day);
  assert.equal(policy.reviewDue(s, '1.0.0', ZERO + 130 * day), false);
  assert.equal(policy.reviewDue(s, '1.0.1', ZERO + 130 * day), true);
});
