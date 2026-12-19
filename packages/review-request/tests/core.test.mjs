import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EMPTY_REVIEW_STATE,
  REVIEW_GAP_MS,
  localDay,
  parseReviewState,
  recordCompletion,
  recoverReviewState,
  reserveAttempt,
  reviewDue,
} from '../src/core.ts';

const DAY = 86_400_000;
const start = new Date(2026, 11, 1, 10, 0).getTime();
const complete = (state, times) => times.reduce((s, t) => recordCompletion(s, t), state);
const threeDays = complete(EMPTY_REVIEW_STATE, [start, start + DAY, start + 2 * DAY]);

test('fresh install and too little use are not due', () => {
  assert.equal(reviewDue(EMPTY_REVIEW_STATE, '1.0', start), false);
  const sameDay = complete(EMPTY_REVIEW_STATE, [start, start + 1000, start + 2000, start + 3000]);
  assert.equal(sameDay.completions, 4);
  assert.equal(sameDay.days.length, 1);
  assert.equal(reviewDue(sameDay, '1.0', start + 4000), false, 'needs three distinct days');
  const twoDays = complete(EMPTY_REVIEW_STATE, [start, start + DAY, start + DAY + 1]);
  assert.equal(reviewDue(twoDays, '1.0', start + 2 * DAY), false);
});

test('three completions on three local days are due', () => {
  assert.equal(reviewDue(threeDays, '1.0', start + 2 * DAY), true);
  assert.deepEqual(threeDays.days, [
    localDay(start),
    localDay(start + DAY),
    localDay(start + 2 * DAY),
  ]);
});

test('recordCompletion does not mutate and keeps at most three days', () => {
  const before = JSON.stringify(EMPTY_REVIEW_STATE);
  const five = complete(
    EMPTY_REVIEW_STATE,
    [0, 1, 2, 3, 4].map((i) => start + i * DAY),
  );
  assert.equal(JSON.stringify(EMPTY_REVIEW_STATE), before);
  assert.equal(five.days.length, 3);
  assert.equal(five.days.at(-1), localDay(start + 4 * DAY));
  assert.equal(five.lastCompletionAt, start + 4 * DAY);
});

test('one attempt per version and per 120 days, then only after a later completion', () => {
  const asked = reserveAttempt(threeDays, '1.0', start + 2 * DAY);
  assert.equal(reviewDue(asked, '1.0', start + 2 * DAY + 1), false, 'no retry after an attempt');
  const later = start + 2 * DAY + REVIEW_GAP_MS + DAY;
  assert.equal(reviewDue(asked, '1.0', later), false, 'same version never again');
  assert.equal(reviewDue(asked, '1.1', start + 3 * DAY), false, 'update inside 120 days');
  assert.equal(reviewDue(asked, '1.1', later), false, 'needs a completion after both limits');
  const used = recordCompletion(asked, later);
  assert.equal(reviewDue(used, '1.1', later), true);
  assert.equal(reviewDue(used, '1.0', later), false);
});

test('stored state round-trips and malformed data is rejected', () => {
  const asked = reserveAttempt(threeDays, '1.0', start + 2 * DAY);
  assert.deepEqual(parseReviewState(JSON.stringify(asked)), asked);
  assert.deepEqual(parseReviewState(JSON.stringify(EMPTY_REVIEW_STATE)), EMPTY_REVIEW_STATE);
  for (const bad of [
    'not json',
    'null',
    '[]',
    JSON.stringify({ ...asked, completions: -1 }),
    JSON.stringify({ ...asked, completions: 1.5 }),
    JSON.stringify({ ...asked, days: ['2026-12-01', '2026-12-01'] }),
    JSON.stringify({ ...asked, days: ['12/01/2026'] }),
    JSON.stringify({ ...asked, days: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'] }),
    JSON.stringify({ ...asked, attemptAt: 'yesterday' }),
    JSON.stringify({ ...asked, attemptVersion: null }),
    JSON.stringify({ ...asked, lastCompletionAt: -5 }),
  ]) {
    assert.equal(parseReviewState(bad), null, bad);
  }
});

test('recovered state blocks an early request', () => {
  const now = start + 10 * DAY;
  const recovered = complete(recoverReviewState('1.0', now), [now, now + DAY, now + 2 * DAY]);
  assert.equal(reviewDue(recovered, '1.0', now + 2 * DAY), false);
  assert.equal(reviewDue(recovered, '1.1', now + 2 * DAY), false);
});
