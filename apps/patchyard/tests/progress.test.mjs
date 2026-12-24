import assert from 'node:assert/strict';
import { test } from 'node:test';
import { workOut } from '../src/core/cutlist.ts';
import { addFabric, applyTemplate, newPlan, removeFabric } from '../src/core/plan.ts';
import {
  keepTrueTicks,
  lastCut,
  nextCut,
  prepareSave,
  tallyOf,
  toggleCut,
} from '../src/core/progress.ts';

// Default plan: fabric a has two lines (squares, binding), fabric b one.
const plan = () => newPlan('in', 'p', 'Porch quilt', 0);
const keys = (p) => workOut(p).fabrics.flatMap((f) => f.lines.map((l) => l.key));
const cutAll = (p, list) => list.reduce((q, k, i) => toggleCut(q, k, i + 1).plan, p);

test('the next cut is the first line that is not ticked, in the order shown', () => {
  const [first, second, third] = keys(plan());
  assert.equal(nextCut(workOut(plan()), []).line.key, first);
  assert.equal(nextCut(workOut(plan()), [first]).line.key, second);
  assert.equal(nextCut(workOut(plan()), [second]).line.key, first);
  assert.equal(nextCut(workOut(plan()), [first, second, third]), null);
});

test('ticking and unticking', () => {
  const p = plan();
  const [first] = keys(p);
  const on = toggleCut(p, first, 5).plan;
  assert.deepEqual([on.cut, on.lastCutAt], [[first], 5]);
  assert.deepEqual(tallyOf(on), { cut: 1, total: 3 });
  assert.deepEqual(toggleCut(on, first, 6).plan.cut, []);
});

test('undo goes to the latest tick that is still a line of the list', () => {
  const p = plan();
  const [first, second] = keys(p);
  assert.equal(lastCut(workOut(p), []), null);
  assert.equal(lastCut(workOut(p), [second, first]), first);
  // A restored plan can carry a tick from an older version of the list.
  assert.equal(lastCut(workOut(p), [second, 'old:line']), second);
});

test('a line that is not in the list cannot be ticked', () => {
  const p = plan();
  assert.equal(toggleCut(p, 'nothing', 5).plan, p);
});

test('finishing a fabric counts once, however often it is unticked and ticked again', () => {
  const p = plan();
  const [a1, a2, b1] = keys(p);
  const one = toggleCut(p, a1, 1);
  assert.equal(one.finishedFabric, false);
  const two = toggleCut(one.plan, a2, 2);
  assert.equal(two.finishedFabric, true);
  const off = toggleCut(two.plan, a2, 3);
  assert.equal(off.finishedFabric, false);
  assert.equal(toggleCut(off.plan, a2, 4).finishedFabric, false);
  assert.equal(toggleCut(two.plan, b1, 5).finishedFabric, true);
});

test('a fabric added after one was removed does not inherit its ticks', () => {
  const p = applyTemplate(plan(), 'rails');
  const third = workOut(p).fabrics[2];
  const ticked = third.lines.reduce((q, l) => toggleCut(q, l.key, 1).plan, p);
  const swapped = applyTemplate(addFabric(removeFabric(ticked, third.fabric.id)), 'rails');
  const { plan: kept, lost } = keepTrueTicks(swapped);
  assert.deepEqual([kept.cut, lost], [[], third.lines.length]);
});

test('saving an edit keeps ticks made after the editor was opened', () => {
  const opened = plan();
  const [first, second] = keys(opened);
  const stored = cutAll(opened, [first, second]);
  const r = prepareSave(opened, { ...opened, name: 'Renamed' }, stored);
  assert.deepEqual([r.kind, r.lost, r.newer], ['ready', 0, false]);
  assert.deepEqual([r.plan.name, r.plan.cut, r.plan.lastCutAt], ['Renamed', [first, second], 2]);
  assert.deepEqual(r.plan.finished, stored.finished);
  // The same rule as for any edit: a tick on a line the draft changes is lost and counted.
  const wide = prepareSave(
    opened,
    { ...opened, binding: { ...opened.binding, width: 48 } },
    stored,
  );
  assert.deepEqual([wide.plan.cut, wide.lost], [[first], 1]);
});

test('unticking after the editor was opened is kept too', () => {
  const stored = plan();
  const opened = cutAll(stored, [keys(stored)[0]]);
  assert.deepEqual(prepareSave(opened, { ...opened, name: 'x' }, stored).plan.cut, []);
});

test('a plan that was deleted is not saved over nothing', () => {
  assert.deepEqual(prepareSave(plan(), plan(), undefined), { kind: 'deleted' });
});

test('a plan edited elsewhere since is reported, and its new fabrics do not pass on their ticks', () => {
  const opened = plan();
  const other = applyTemplate(opened, 'rails');
  const third = workOut(other).fabrics[2];
  const stored = { ...toggleCut(other, third.lines[0].key, 5).plan, updatedAt: 9 };
  // The old editor adds its own third fabric, which gets the same id.
  const draft = applyTemplate(opened, 'rails');
  const r = prepareSave(opened, draft, stored);
  assert.deepEqual([r.kind, r.newer, r.plan.cut, r.lost], ['ready', true, [], 1]);
  assert.ok(r.plan.nextFabric >= stored.nextFabric);
});

test('an edit keeps ticks only on lines that did not change, and says how many were lost', () => {
  const p = cutAll(plan(), keys(plan()));
  // A name change leaves every line alone.
  assert.deepEqual(keepTrueTicks({ ...p, name: 'Other' }), {
    plan: { ...p, name: 'Other' },
    lost: 0,
  });
  // One more row changes every count.
  const bigger = keepTrueTicks({ ...p, size: { kind: 'grid', across: 5, down: 7 } });
  assert.deepEqual([bigger.plan.cut, bigger.lost], [[], 3]);
  // A wider binding changes the binding line only.
  const wide = keepTrueTicks({ ...p, binding: { ...p.binding, width: 48 } });
  assert.equal(wide.lost, 1);
});
