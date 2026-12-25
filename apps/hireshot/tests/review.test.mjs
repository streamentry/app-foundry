import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EMPTY_REVIEW_STATE,
  recordCompletion,
  reserveAttempt,
  reviewDue,
} from '../../../packages/review-request/src/core.ts';
import { finishBack, reopenBack } from '../src/core/hire.ts';
import { allBack, away, HOUR, must, NOW } from './support/hires.mjs';

const DAY = 24 * HOUR;
const finish = (state, hire, now) => {
  const result = finishBack(hire, now);
  return { hire: result.hire, state: result.task ? recordCompletion(state, now) : state };
};

test('the rating prompt waits for three finished returns on three days', () => {
  let state = EMPTY_REVIEW_STATE;
  for (const [n, now] of [
    [1, NOW],
    [2, NOW + HOUR],
    [3, NOW + DAY],
  ])
    state = finish(state, allBack(away(n, 1)), now).state;
  assert.equal(reviewDue(state, '1.0.0', NOW + DAY), false, 'three returns on two days');
  state = finish(state, allBack(away(4, 1)), NOW + 2 * DAY).state;
  assert.equal(reviewDue(state, '1.0.0', NOW + 2 * DAY), true);
  state = reserveAttempt(state, '1.0.0', NOW + 2 * DAY);
  assert.equal(reviewDue(state, '1.0.0', NOW + 200 * DAY), false, 'once per version');
  assert.equal(reviewDue(state, '1.1.0', NOW + 60 * DAY), false, 'once per 120 days');
});

test('finishing the same return again does not count again', () => {
  let { hire, state } = finish(EMPTY_REVIEW_STATE, allBack(away(1, 1)), NOW);
  for (let i = 1; i < 5; i += 1)
    ({ hire, state } = finish(state, must(reopenBack(hire)), NOW + i * DAY));
  assert.equal(state.completions, 1);
});
