/** Days, lengths, the drawing of a lot, the picker, finished tasks and the review rule. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EMPTY_REVIEW_STATE,
  recordCompletion,
  reserveAttempt,
  reviewDue,
} from '../../../packages/review-request/src/core.ts';
import { checkStash } from '../src/domain/check.ts';
import { addDays, atHour, dayOf, daysBetween, isDay } from '../src/domain/days.ts';
import { heldInFull, projectFinished } from '../src/domain/milestone.ts';
import { sampleStash } from '../src/domain/sample.ts';
import { metresFrom, shownLength } from '../src/domain/settings.ts';
import {
  hold,
  holdPart,
  holdPlan,
  openAmount,
  plan,
  release,
  saveNeed,
  saveProject,
  shoppingList,
} from '../src/domain/stash.ts';
import { drawLot, pickTo, step } from '../src/domain/strip.ts';
import { must, need, project, stash1, TODAY } from './kit.mjs';

const N = (s, id = 'n1') => s.needs.find((n) => n.id === id);

test('days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-03-01', '2026-04-01'), 31);
  assert.equal(daysBetween('2026-04-01', '2026-03-31'), -1);
  assert.equal(dayOf(new Date(atHour('2026-07-05', 20))), '2026-07-05');
  assert.equal(new Date(atHour('2026-07-05', 20)).getHours(), 20);
  for (const bad of ['2026-02-29', '2026-13-01', '26-1-1', '', null, 5])
    assert.equal(isDay(bad), false);
});

test('a length typed in yards reads the same after it was kept in metres', () => {
  for (let yards = 1; yards <= 3000; yards += 1)
    assert.equal(shownLength(metresFrom(yards, 'yards'), 'yards'), yards);
  assert.equal(shownLength(metresFrom(220, 'yards'), 'metres'), 201);
  assert.equal(metresFrom(200, 'metres'), 200);
});

test('a lot is drawn skein by skein, held yarn first', () => {
  assert.deepEqual(drawLot(35, 12, 12), {
    skeins: [
      { size: 10, held: 10 },
      { size: 10, held: 2 },
      { size: 10, held: 0 },
      { size: 5, held: 0 },
    ],
    more: 0,
  });
  const long = drawLot(455, 455, 12);
  assert.deepEqual([long.skeins.length, long.more], [12, 335]);
  assert.deepEqual(drawLot(0, 0, 12), { skeins: [], more: 0 });
  for (let t = 0; t <= 130; t += 1) {
    const { skeins, more } = drawLot(t, Math.floor(t / 2), 9);
    assert.equal(
      skeins.reduce((sum, s) => sum + s.size, more),
      t,
    );
  }
});

test('picking by touch', () => {
  assert.equal(pickTo(0, 3, 120), 40);
  assert.equal(pickTo(40, 3, 120), 30, 'touching the last one again takes it off');
  assert.equal(pickTo(40, 3, 38), 38, 'never more than there is');
  assert.equal(pickTo(38, 3, 38), 30);
  assert.equal(step(38, 5, 0, 40), 40);
  assert.equal(step(1, -5, 0, 40), 0);
  assert.equal(step(5, -5, 1, 40), 1);
});

test('what there is can be put by before the rest is bought', () => {
  let s = must(saveNeed(stash1(), need('n1', 'cardi', 'merino', 85)));
  s = must(holdPart(s, N(s), plan(s, N(s)), (i) => `h${i}`));
  assert.deepEqual(
    s.holds.map((h) => [h.lotId, h.amount]),
    [['C', 70]],
  );
  assert.equal(plan(s, N(s)).buySameLot, 2);
  let m = must(saveNeed(stash1(), need('n1', 'cardi', 'merino', 200, { oneLot: false })));
  m = must(holdPart(m, N(m), plan(m, N(m)), (i) => `h${i}`));
  assert.equal(openAmount(m, N(m)), 50);
  assert.equal(must(holdPart(m, N(m), plan(m, N(m)), (i) => `g${i}`)), m, 'nothing left to take');
});

test('a finished task: a need held in full, or a project finished', () => {
  const before = stash1();
  const part = must(hold(before, 'n1', 'C', 20, 'h'));
  const full = must(hold(part, 'n1', 'C', 40, 'h'));
  assert.equal(heldInFull(before, part, 'n1'), false);
  assert.equal(heldInFull(part, full, 'n1'), true);
  assert.equal(heldInFull(full, full, 'n1'), false);
  assert.equal(heldInFull(full, release(full, 'h'), 'n1'), false);
  const smaller = must(saveNeed(part, { ...N(part), amount: 20 }));
  assert.equal(heldInFull(part, smaller, 'n1'), false, 'asking for less is not a hold');
  const end = (s, status) => saveProject(s, { ...s.projects[0], status });
  assert.equal(projectFinished(full, end(full, 'done'), 'cardi'), true);
  assert.equal(projectFinished(full, end(full, 'dropped'), 'cardi'), false);
  assert.equal(projectFinished(end(full, 'done'), end(full, 'done'), 'cardi'), false);
  const bare = saveProject(before, project('empty'));
  const done = saveProject(bare, project('empty', { status: 'done' }));
  assert.equal(projectFinished(bare, done, 'empty'), false, 'no yarn, no task');
});

test('review: three finished tasks on three different days, then once per version and 120 days', () => {
  const at = (day, hour = 20) => atHour(day, hour);
  let r = EMPTY_REVIEW_STATE;
  for (const h of [9, 12, 20]) r = recordCompletion(r, at(TODAY, h));
  assert.equal(reviewDue(r, '1.0.0', at(TODAY, 21)), false, 'three on one day');
  r = recordCompletion(r, at(addDays(TODAY, 1)));
  assert.equal(reviewDue(r, '1.0.0', at(addDays(TODAY, 1), 21)), false, 'two days');
  r = recordCompletion(r, at(addDays(TODAY, 9)));
  assert.equal(reviewDue(r, '1.0.0', at(addDays(TODAY, 9), 21)), true);
  r = recordCompletion(
    reserveAttempt(r, '1.0.0', at(addDays(TODAY, 9), 21)),
    at(addDays(TODAY, 200)),
  );
  assert.equal(reviewDue(r, '1.0.0', at(addDays(TODAY, 200), 21)), false, 'same version');
  assert.equal(reviewDue(r, '1.1.0', at(addDays(TODAY, 200), 21)), true);
});

test('the sample stash is a valid stash that shows every answer worth showing', () => {
  const s = sampleStash(TODAY);
  assert.deepEqual(checkStash(s), { ok: true, stash: s });
  const kinds = s.needs.filter((n) => n.projectId !== 'sample-socks').map((n) => plan(s, n).kind);
  assert.deepEqual(kinds, ['covered', 'short', 'one-lot', 'short']);
  assert.equal(shoppingList(s).length, 2);
  const shawl = N(s, 'sample-n-shawl');
  assert.equal(must(holdPlan(s, shawl, plan(s, shawl), (i) => `z${i}`)).holds.length, 2);
});
