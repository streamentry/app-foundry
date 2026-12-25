import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EMPTY_REVIEW_STATE,
  recordCompletion,
  reserveAttempt,
  reviewDue,
} from '../../../packages/review-request/src/core.ts';
import { workOut } from '../src/core/cutlist.ts';
import { addFabric, newPlan } from '../src/core/plan.ts';
import { toggleCut } from '../src/core/progress.ts';

const DAY = 86_400_000;
const T0 = new Date(2026, 0, 5, 12).getTime();

/** Cuts one whole fabric on each day and feeds the shared policy the way the plan screen does. */
function season(days, repeat = 1) {
  const cells = (p) => ({
    ...p,
    block: {
      ...p.block,
      per: 2,
      cells: ['a', 'b', 'c', 'a'].map((f) => ({ kind: 'square', fabrics: [f], turn: 0 })),
    },
  });
  let plan = cells(addFabric(newPlan('in', 'p', 'P', T0)));
  let state = EMPTY_REVIEW_STATE;
  workOut(plan)
    .fabrics.slice(0, days)
    .forEach((f, day) => {
      for (const l of f.lines)
        for (let i = 0; i < repeat; i++) {
          const r = toggleCut(plan, l.key, T0 + day * DAY);
          plan = r.plan;
          if (r.finishedFabric) state = recordCompletion(state, T0 + day * DAY);
        }
    });
  return state;
}

test('a fresh install and two fabrics on two days are not enough', () => {
  assert.equal(reviewDue(EMPTY_REVIEW_STATE, '1.0.0', T0), false);
  assert.equal(reviewDue(season(2), '1.0.0', T0 + 2 * DAY), false);
});

test('three fabrics finished on three days make a request possible', () => {
  assert.equal(reviewDue(season(3), '1.0.0', T0 + 3 * DAY), true);
});

test('unticking and ticking the same line adds nothing', () => {
  assert.equal(season(1, 5).completions, 1);
});

test('one attempt per version and per 120 days', () => {
  const asked = reserveAttempt(season(3), '1.0.0', T0 + 3 * DAY);
  assert.equal(reviewDue(recordCompletion(asked, T0 + 4 * DAY), '1.0.0', T0 + 200 * DAY), false);
  assert.equal(reviewDue(recordCompletion(asked, T0 + 60 * DAY), '1.1.0', T0 + 60 * DAY), false);
  assert.equal(reviewDue(recordCompletion(asked, T0 + 130 * DAY), '1.1.0', T0 + 130 * DAY), true);
});
