import assert from 'node:assert/strict';
import { test } from 'node:test';
import { workOut } from '../src/core/cutlist.ts';
import { EMPTY_LOG, LINES, planNudges, settleNudges } from '../src/core/nudges.ts';
import { newPlan } from '../src/core/plan.ts';
import { toggleCut } from '../src/core/progress.ts';

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 14, 18, 30).getTime(); // a Monday evening
const ON = { cut: true, shop: true, hour: 10 };
const uncut = (id = 'u', name = 'Porch quilt') => newPlan('in', id, name, NOW - DAY);
const begun = (id = 'b', name = 'Attic quilt') => {
  const p = uncut(id, name);
  return toggleCut(p, workOut(p).fabrics[0].lines[0].key, NOW - DAY).plan;
};
const done = () => {
  const p = uncut('d', 'Done');
  return workOut(p)
    .fabrics.flatMap((f) => f.lines)
    .reduce((q, l) => toggleCut(q, l.key, NOW).plan, p);
};
const run = (over = {}) =>
  planNudges({ plans: [begun(), uncut()], prefs: ON, now: NOW, log: EMPTY_LOG, ...over });

test('nothing without a true reason or without consent', () => {
  assert.deepEqual(run({ plans: [] }), []);
  assert.deepEqual(run({ plans: [done()] }), []);
  assert.deepEqual(run({ prefs: { ...ON, cut: false, shop: false } }), []);
  assert.deepEqual(run({ plans: [begun()], prefs: { ...ON, cut: false } }), []);
  assert.deepEqual(run({ plans: [uncut()], prefs: { ...ON, shop: false } }), []);
});

test('at most three, the first after three days, at least three days apart, none after 21 days', () => {
  for (const plans of [
    [begun()],
    [uncut()],
    [begun(), uncut()],
    [begun('x'), begun('y'), uncut('z'), uncut('w')],
  ]) {
    const out = run({ plans });
    assert.ok(out.length >= 1 && out.length <= 3);
    assert.ok(out[0].at - NOW >= 3 * DAY);
    out.slice(1).forEach((n, i) => assert.ok(n.at - out[i].at >= 3 * DAY));
    assert.ok(out.at(-1).at - NOW <= 21 * DAY);
  }
});

test('gaps grow while nobody comes back', () => {
  const at = run({ plans: [begun('x'), begun('y'), begun('z')] }).map((n) => n.at);
  assert.ok(at[2] - at[1] > at[1] - at[0]);
});

test('a shopping reminder moved to Saturday pushes the next one back', () => {
  // Sunday evening, 13 December. The shop turn lands on Saturday 19; day 8 is Monday 21, only two days later.
  const now = new Date(2026, 11, 13, 18, 30).getTime();
  const out = run({
    now,
    prefs: { ...ON, hour: 19 },
    log: { ...EMPTY_LOG, history: [{ kind: 'cut', line: 0, at: now - 30 * DAY, planId: 'old' }] },
  });
  assert.deepEqual(
    out.slice(0, 2).map((n) => [n.kind, new Date(n.at).getDate()]),
    [
      ['shop', 19],
      ['cut', 22],
    ],
  );
});

test('the chosen hour is used and quiet hours win over a bad setting', () => {
  for (const [hour, want] of [
    [17, 17],
    [3, 8],
    [23, 20],
  ]) {
    for (const n of run({ prefs: { ...ON, hour } })) assert.equal(new Date(n.at).getHours(), want);
  }
});

test('the shopping reminder waits for a Saturday and names the amount to buy', () => {
  const [n] = run({ plans: [uncut()] });
  assert.equal(n.kind, 'shop');
  assert.equal(new Date(n.at).getDay(), 6);
  const buy = `${n.title} ${n.body}`;
  assert.ok(buy.includes('2 5/8 yd') && buy.includes('Indigo') && buy.includes('Porch quilt'), buy);
});

test('the next-cut reminder names the real next cut', () => {
  const [n] = run({ plans: [begun()] });
  assert.equal(n.kind, 'cut');
  assert.equal(n.planId, 'b');
  assert.ok(`${n.title} ${n.body}`.includes('7 strips of Indigo, 2 1/2 in wide'), n.body);
});

test('at least six lines each, all different, all filled, none shouting', () => {
  for (const [kind, plans] of [
    ['cut', [begun()]],
    ['shop', [uncut()]],
  ]) {
    assert.ok(LINES[kind].length >= 6);
    assert.equal(new Set(LINES[kind].map((l) => l.title + l.body)).size, LINES[kind].length);
    LINES[kind].forEach((_, i) => {
      const [n] = run({
        plans,
        log: { ...EMPTY_LOG, history: [{ kind, line: i, at: NOW - 30 * DAY, planId: 'old' }] },
      });
      assert.equal(n.line, (i + 1) % LINES[kind].length);
      assert.ok(!/[{}!]|undefined/.test(n.title + n.body), n.title + n.body);
      assert.ok(`${n.title} ${n.body}`.includes(plans[0].name), 'names the plan');
    });
  }
});

test('no line twice in a row, within a plan of three or after an earlier one', () => {
  const out = run({ plans: [begun('x'), begun('y'), begun('z')] });
  assert.equal(new Set(out.map((n) => n.line)).size, 3);
});

test('one plan is not mentioned for the same reason twice within 14 days', () => {
  const out = run({ plans: [begun()] });
  const same = out.filter((n) => n.kind === 'cut');
  same.slice(1).forEach((n, i) => assert.ok(n.at - same[i].at >= 14 * DAY));
  const [later] = run({
    plans: [begun()],
    log: { ...EMPTY_LOG, history: [{ kind: 'cut', line: 0, at: NOW - 2 * DAY, planId: 'b' }] },
  });
  assert.ok(later.at >= NOW + 12 * DAY);
});

test('both reasons take turns', () => {
  const kinds = run({ plans: [begun('x'), begun('y'), uncut('z'), uncut('w')] }).map((n) => n.kind);
  assert.notEqual(kinds[0], kinds[1]);
});

test('finishing or deleting the plan cancels: planning again leaves it out', () => {
  assert.ok(run({ plans: [begun()] }).length > 0);
  assert.deepEqual(run({ plans: [done()] }), []);
  assert.ok(run({ plans: [uncut()] }).every((n) => n.planId === 'u'));
});

test('a visit within a day of a reminder counts as an answer, a later one as ignored', () => {
  const planned = run();
  const log = { ...EMPTY_LOG, planned, ignored: 2 };
  assert.deepEqual(settleNudges(log, planned[0].at - 1), { ...log, planned: [] });
  const answered = settleNudges(log, planned[0].at + DAY / 2);
  assert.deepEqual([answered.ignored, answered.history.length], [0, 1]);
  const late = settleNudges({ ...log, ignored: 0 }, planned[1].at + 2 * DAY);
  assert.deepEqual([late.ignored, late.history.length, late.planned], [2, 2, []]);
});

test('after three ignored in a row there is a single one, a week later', () => {
  const out = run({ log: { ...EMPTY_LOG, ignored: 3 } });
  assert.equal(out.length, 1);
  assert.ok(out[0].at - NOW >= 7 * DAY);
});

test('the log does not grow for ever', () => {
  let log = EMPTY_LOG;
  for (let i = 1; i <= 60; i++)
    log = settleNudges({ ...log, planned: [{ kind: 'cut', line: 0, at: i, planId: 'p' }] }, i);
  assert.ok(log.history.length <= 20);
});

test('a long plan name is shortened in the title and kept in the text', () => {
  const name = 'Grandmother Eleanor and the long winter quilt';
  for (let line = 0; line < LINES.cut.length; line++) {
    const [n] = run({
      plans: [begun('b', name)],
      log: { ...EMPTY_LOG, history: [{ kind: 'cut', line, at: NOW - 30 * DAY, planId: 'old' }] },
    });
    assert.ok([...n.title].length <= 48, n.title);
  }
});

test('names are copied as typed, even when they look like a placeholder', () => {
  const [n] = run({ plans: [begun('b', '{width} $& quilt')] });
  assert.ok(`${n.title} ${n.body}`.includes('{width} $& quilt'));
});
