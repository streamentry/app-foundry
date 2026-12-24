/** What a one-lot need remembers, and what may not be promised twice. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  hold,
  holdPlan,
  knitUp,
  plan,
  release,
  removeLot,
  saveLot,
  saveNeed,
  saveProject,
  shoppingList,
} from '../src/domain/stash.ts';
import { lot, must, need, project, stash1, yarn } from './kit.mjs';
import { saveYarn } from '../src/domain/stash.ts';

const N = (s, id = 'n1') => s.needs.find((n) => n.id === id);
const L = (s, id) => s.lots.find((l) => l.id === id);

/** The cardigan has 2.0 of lot A knitted in and holds nothing. */
function begun() {
  let s = must(hold(stash1(), 'n1', 'A', 20, 'h'));
  s = must(knitUp(s, 'h', 20));
  return s;
}

test('knitting up remembers the lot, and the check stays with it while nothing is held', () => {
  let s = begun();
  assert.equal(N(s).lotUsedId, 'A');
  assert.equal(s.holds.length, 0);
  // Lot C (7.0) would cover the 4.0 still open, but the cardigan was begun in lot A, which has 2.0 left.
  const p = plan(s, N(s));
  assert.equal(p.kind, 'short');
  assert.equal(p.best.lotId, 'A');
  assert.equal(p.buySameLot, 2);
  s = must(saveLot(s, { ...L(s, 'A'), onHand: 40 }));
  assert.deepEqual([plan(s, N(s)).kind, plan(s, N(s)).lot.lotId], ['one-lot', 'A']);
});

test('a one-lot need never holds from a second lot', () => {
  let s = begun();
  assert.equal(hold(s, 'n1', 'C', 10, 'x').fault, 'other-lot');
  s = must(hold(s, 'n1', 'A', 10, 'h2'));
  assert.equal(hold(s, 'n1', 'C', 10, 'x').fault, 'other-lot');
  s = release(s, 'h2');
  assert.equal(
    hold(s, 'n1', 'C', 10, 'x').fault,
    'other-lot',
    'letting go does not undo the knitting',
  );
  let fresh = must(hold(stash1(), 'n1', 'A', 10, 'h'));
  fresh = release(fresh, 'h');
  assert.equal(
    hold(fresh, 'n1', 'C', 60, 'x').ok,
    true,
    'nothing knitted: the choice is open again',
  );
});

test('mixing can be allowed at any time, but not taken back once lots are mixed', () => {
  let s = must(saveNeed(begun(), { ...N(begun()), oneLot: false }));
  assert.equal(plan(s, N(s)).kind, 'mix');
  assert.equal(saveNeed(s, { ...N(s), oneLot: true }).ok, true, 'only lot A so far');
  s = must(hold(s, 'n1', 'B', 10, 'b'));
  assert.equal(saveNeed(s, { ...N(s), oneLot: true }).fault, 'mixed');
  s = must(knitUp(s, 'b', 10));
  assert.equal(N(s).lotUsedId, null, 'two lots are in it now');
  assert.equal(saveNeed(s, { ...N(s), oneLot: true }).fault, 'mixed');
  assert.equal(saveNeed(s, { ...N(s), amount: 70 }).ok, true, 'other changes still work');
});

test('the lot and the yarn of a begun need cannot be swapped out', () => {
  let s = begun();
  s = saveYarn(s, yarn('alpaca'));
  assert.equal(saveNeed(s, { ...N(s), yarnId: 'alpaca' }).fault, 'started');
  assert.equal(
    N(must(saveNeed(s, { ...N(s), lotUsedId: 'C' }))).lotUsedId,
    'A',
    'only knitting sets it',
  );
  assert.equal(removeLot(s, 'A').fault, 'started');
  s = saveProject(s, { ...s.projects[0], status: 'done' });
  s = must(removeLot(s, 'A'));
  assert.equal(N(s).lotUsedId, null);
  // Taken up again: its lot is gone, so no other lot is offered as a match.
  s = saveProject(s, { ...s.projects[0], status: 'making' });
  const p = plan(s, N(s));
  assert.deepEqual(
    [p.kind, p.best, p.buySameLot, p.buyNewLot, p.mixWouldCover],
    ['short', null, null, 4, true],
  );
  assert.equal(hold(s, 'n1', 'C', 10, 'x').fault, 'other-lot');
});

test('the shopping list does not count the same skeins for two projects', () => {
  let s = stash1(); // the cardigan could take 6.0 of lot C (7.0)
  s = saveProject(s, project('vest', { createdAt: 2 }));
  s = must(saveNeed(s, need('n2', 'vest', 'merino', 50)));
  assert.equal(plan(s, N(s, 'n2')).kind, 'one-lot', 'on its own page the vest fits in lot C');
  const [line, ...rest] = shoppingList(s);
  assert.equal(rest.length, 0);
  assert.equal(line.needId, 'n2');
  assert.deepEqual(
    [line.matchLotId, line.matchDyeLot, line.buySameLot, line.buyNewLot],
    ['A', '4471', 1, 5],
  );
  // Once the cardigan holds its yarn both answers agree.
  s = must(holdPlan(s, N(s), plan(s, N(s)), (i) => `h${i}`));
  assert.equal(plan(s, N(s, 'n2')).best.lotId, 'A');
  assert.deepEqual(shoppingList(s), [line]);
});

test('two projects short in the same lot are both counted in full', () => {
  let s = must(saveNeed(stash1(), need('n1', 'cardi', 'merino', 85)));
  s = saveProject(s, project('vest', { createdAt: 2 }));
  s = must(saveNeed(s, need('n2', 'vest', 'merino', 75)));
  const list = shoppingList(s);
  assert.deepEqual(
    list.map((l) => [l.matchDyeLot, l.buySameLot]),
    [
      ['5120', 2],
      ['4471', 4],
    ],
  );
});

test('an extra lot of nothing changes no plan', () => {
  const s = must(saveLot(stash1(), lot('Z', 'merino', '0000', 0, 0)));
  assert.deepEqual(plan(s, N(s)), plan(stash1(), N(stash1())));
});
