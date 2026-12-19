import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMPTY_REVIEW, REVIEW_GAP_MS, parseReviewLog, recordCompletion, reserveAttempt, reviewDue } from '../src/review.ts';

const DAY = 86_400_000;
const t0 = new Date(2026, 11, 1, 12).getTime();
const on = (log, at) => recordCompletion(log, at);

test('needs three completions on three local days', () => {
  let log = on(on(on(EMPTY_REVIEW, t0), t0 + 1000), t0 + 2000);
  assert.equal(reviewDue(log, '1.0.0', t0), false, 'one day only');
  log = on(log, t0 + DAY);
  assert.equal(reviewDue(log, '1.0.0', t0 + DAY), false, 'two days');
  log = on(log, t0 + 2 * DAY);
  assert.equal(reviewDue(log, '1.0.0', t0 + 2 * DAY), true);
});

test('one attempt per version and per 120 days, then only after a later session', () => {
  let log = [0, 1, 2].reduce((l, d) => on(l, t0 + d * DAY), EMPTY_REVIEW);
  log = reserveAttempt(log, '1.0.0', t0 + 2 * DAY);
  assert.equal(reviewDue(on(log, t0 + 3 * DAY), '1.0.0', t0 + 3 * DAY), false, 'same version');
  assert.equal(reviewDue(on(log, t0 + 3 * DAY), '1.1.0', t0 + 3 * DAY), false, 'within 120 days');
  const later = t0 + 2 * DAY + REVIEW_GAP_MS + DAY;
  assert.equal(reviewDue(log, '1.1.0', later), false, 'no session since the attempt');
  assert.equal(reviewDue(on(log, later), '1.1.0', later), true);
});

test('the saved log is validated and an unreadable one never asks early', () => {
  const log = [0, 1, 2].reduce((l, d) => on(l, t0 + d * DAY), EMPTY_REVIEW);
  assert.deepEqual(parseReviewLog(JSON.stringify(log)), log);
  assert.deepEqual(parseReviewLog(null), EMPTY_REVIEW);
  assert.deepEqual(parseReviewLog(JSON.stringify({ days: ['x', 3], completions: -1 })), EMPTY_REVIEW);
  const broken = parseReviewLog('{');
  assert.equal(reviewDue(on(on(on(broken, t0), t0 + DAY), t0 + 2 * DAY), '1.0.0', t0 + 2 * DAY), false);
});
