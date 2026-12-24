import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatSkeins,
  freeOnLot,
  hold,
  holdPlan,
  knitUp,
  metresFor,
  openAmount,
  parseSkeins,
  plan,
  release,
  removeLot,
  removeNeed,
  removeProject,
  removeYarn,
  sameDyeLot,
  saveLot,
  saveNeed,
  saveProject,
  shoppingList,
  tenthsForMetres,
  yarnTotals,
} from '../src/domain/stash.ts';
import { lot, must, need, project, stash1, yarn } from './kit.mjs';

const N = (s, id) => s.needs.find((n) => n.id === id);
const L = (s, id) => s.lots.find((l) => l.id === id);
const ids = (i) => `h${i}`;

test('one lot: the smallest lot that is big enough is offered', () => {
  const s = stash1();
  const p = plan(s, N(s, 'n1'));
  assert.equal(p.kind, 'one-lot');
  assert.equal(p.lot.lotId, 'C');
  assert.equal(p.open, 60);
  // A 3-skein need takes lot B (3.0), not A (4.0) or C (7.0).
  const s2 = must(saveNeed(saveProject(s, project('hat')), need('n2', 'hat', 'merino', 30)));
  assert.equal(plan(s2, N(s2, 'n2')).lot.lotId, 'B');
});

test('short in one lot: both ways out are given in whole skeins', () => {
  let s = stash1();
  s = must(saveNeed(s, need('n1', 'cardi', 'merino', 85)));
  const p = plan(s, N(s, 'n1'));
  assert.equal(p.kind, 'short');
  assert.equal(p.best.lotId, 'C');
  assert.equal(p.buySameLot, 2); // 8.5 - 7.0 = 1.5, so 2 skeins
  assert.equal(p.buyNewLot, 9);
  assert.equal(p.mixWouldCover, true); // 15.0 free in all, but in four lots
});

test('an unlabelled lot is never the lot to match', () => {
  let s = stash1();
  for (const id of ['A', 'B', 'C']) s = must(saveLot(s, { ...L(s, id), onHand: 0 }));
  s = must(saveLot(s, { ...L(s, 'U'), onHand: 50 }));
  const p = plan(s, N(s, 'n1'));
  assert.equal(p.kind, 'short');
  assert.equal(p.best, null);
  assert.equal(p.buySameLot, null);
  assert.equal(p.buyNewLot, 6);
  // But an unlabelled lot that is big enough on its own is one lot.
  s = must(saveLot(s, { ...L(s, 'U'), onHand: 60 }));
  assert.equal(plan(s, N(s, 'n1')).kind, 'one-lot');
});

test('holding takes yarn off the free count and never promises it twice', () => {
  let s = stash1();
  s = must(holdPlan(s, N(s, 'n1'), plan(s, N(s, 'n1')), ids));
  assert.equal(freeOnLot(s, L(s, 'C')), 10);
  assert.equal(openAmount(s, N(s, 'n1')), 0);
  assert.deepEqual(plan(s, N(s, 'n1')), { kind: 'covered', lotIds: ['C'], mixed: false });
  s = saveProject(s, project('hat', { createdAt: 2 }));
  s = must(saveNeed(s, need('n2', 'hat', 'merino', 20)));
  assert.deepEqual(hold(s, 'n2', 'C', 20, 'x'), { ok: false, fault: 'over-free' });
  assert.deepEqual(yarnTotals(s, 'merino'), { onHand: 150, held: 60, free: 90, lots: 4 });
});

test('a need that started a lot stays with that lot', () => {
  let s = stash1();
  // No other lot covers all 6.0 of it; when one does, see "switch" in promises.test.mjs.
  s = must(saveLot(s, { ...L(s, 'C'), onHand: 50 }));
  s = must(hold(s, 'n1', 'A', 40, 'h'));
  const p = plan(s, N(s, 'n1'));
  assert.equal(p.kind, 'short');
  assert.equal(p.best.lotId, 'A');
  assert.equal(p.open, 20);
  assert.equal(p.buySameLot, 2);
  assert.equal(p.buyNewLot, 6);
  assert.equal(p.mixWouldCover, true);
  // Two more skeins of 4471 arrive.
  s = must(saveLot(s, { ...L(s, 'A'), onHand: 60 }));
  assert.equal(plan(s, N(s, 'n1')).kind, 'one-lot');
});

test('mixing allowed: small lots are used up first', () => {
  let s = stash1();
  s = must(saveNeed(s, { ...N(s, 'n1'), oneLot: false, amount: 60 }));
  const p = plan(s, N(s, 'n1'));
  assert.equal(p.kind, 'mix');
  assert.deepEqual(
    p.take.map((t) => [t.lot.lotId, t.amount]),
    [
      ['U', 10],
      ['B', 30],
      ['A', 20],
    ],
  );
  s = must(holdPlan(s, N(s, 'n1'), p, ids));
  assert.equal(openAmount(s, N(s, 'n1')), 0);
  s = must(saveNeed(s, { ...N(s, 'n1'), amount: 200 }));
  const short = plan(s, N(s, 'n1'));
  assert.equal(short.kind, 'short');
  assert.equal(short.buyNewLot, 5); // 20.0 - 6.0 held - 9.0 free = 5.0
});

test('knitting up moves yarn from shelf and hold to used, all or nothing', () => {
  let s = stash1();
  s = must(hold(s, 'n1', 'C', 60, 'h'));
  s = must(knitUp(s, 'h', 25));
  assert.equal(L(s, 'C').onHand, 45);
  assert.equal(N(s, 'n1').used, 25);
  assert.equal(s.holds[0].amount, 35);
  assert.equal(openAmount(s, N(s, 'n1')), 0);
  assert.deepEqual(knitUp(s, 'h', 36), { ok: false, fault: 'over-free' });
  s = must(knitUp(s, 'h', 35));
  assert.equal(s.holds.length, 0);
  assert.equal(L(s, 'C').onHand, 10);
  assert.equal(plan(s, N(s, 'n1')).kind, 'covered');
});

test('finishing, dropping or deleting a project lets its yarn go', () => {
  for (const end of ['done', 'dropped']) {
    let s = stash1();
    s = must(hold(s, 'n1', 'C', 60, 'h'));
    s = saveProject(s, { ...s.projects[0], status: end });
    assert.equal(s.holds.length, 0);
    assert.equal(freeOnLot(s, L(s, 'C')), 70);
    assert.deepEqual(hold(s, 'n1', 'C', 10, 'h2'), { ok: false, fault: 'closed' });
  }
  let s = must(hold(stash1(), 'n1', 'C', 60, 'h'));
  s = removeProject(s, 'cardi');
  assert.deepEqual([s.projects.length, s.needs.length, s.holds.length], [0, 0, 0]);
});

test('refusals: bad amounts, twins, wrong yarn, held yarn', () => {
  let s = stash1();
  assert.equal(saveLot(s, lot('A2', 'merino', ' 4471 ', 10)).fault, 'duplicate-lot');
  assert.equal(saveLot(s, lot('U2', 'merino', '', 10)).ok, true); // unknown lots never merge
  assert.equal(saveLot(s, lot('X', 'nope', '1', 10)).fault, 'missing');
  assert.equal(saveLot(s, lot('X', 'merino', '9', 1.5)).fault, 'amount');
  assert.equal(saveLot(s, lot('X', 'merino', '9', -1)).fault, 'amount');
  assert.equal(saveNeed(s, need('z', 'cardi', 'merino', 0)).fault, 'amount');
  assert.equal(saveNeed(s, need('z', 'ghost', 'merino', 10)).fault, 'missing');
  assert.equal(hold(s, 'n1', 'C', 0, 'h').fault, 'amount');
  assert.equal(hold(s, 'n1', 'C', 71, 'h').fault, 'over-free');
  s = { ...s, yarns: [...s.yarns, yarn('alpaca')] };
  s = must(saveLot(s, lot('P', 'alpaca', '1', 50)));
  assert.equal(hold(s, 'n1', 'P', 10, 'h').fault, 'other-yarn');
  s = must(hold(s, 'n1', 'C', 60, 'h'));
  assert.equal(saveLot(s, { ...L(s, 'C'), onHand: 59 }).fault, 'held');
  assert.equal(removeLot(s, 'C').fault, 'held');
  assert.equal(removeYarn(s, 'merino').fault, 'in-use');
  assert.equal(saveNeed(s, { ...N(s, 'n1'), yarnId: 'alpaca' }).fault, 'held');
  s = release(s, 'h');
  assert.equal(removeLot(s, 'C').ok, true);
  s = removeNeed(s, 'n1');
  const gone = must(removeYarn(s, 'merino'));
  assert.equal(
    gone.lots.some((l) => l.yarnId === 'merino'),
    false,
  );
});

test('shopping list covers open projects only, oldest first', () => {
  let s = stash1();
  s = must(saveNeed(s, need('n1', 'cardi', 'merino', 85)));
  s = saveProject(s, project('old', { createdAt: 0 }));
  s = must(saveNeed(s, need('n0', 'old', 'merino', 200, { oneLot: false })));
  s = saveProject(s, project('shelved', { status: 'dropped', createdAt: 5 }));
  const list = shoppingList(s);
  assert.deepEqual(
    list.map((l) => l.needId),
    ['n0', 'n1'],
  );
  // The older project takes every free skein, so the cardigan has no lot left to match.
  assert.deepEqual([list[1].matchDyeLot, list[1].buySameLot, list[1].buyNewLot], [null, null, 9]);
  assert.equal(list[0].matchDyeLot, null);
  assert.equal(list[0].buyNewLot, 5);
});

test('amounts: reading, writing and metres', () => {
  assert.equal(parseSkeins('3'), 30);
  assert.equal(parseSkeins(' 3,5 '), 35);
  assert.equal(parseSkeins('0.5'), 5);
  for (const bad of ['', '3.55', '-1', '1e3', 'abc', '3.', '99999'])
    assert.equal(parseSkeins(bad), null, bad);
  assert.equal(formatSkeins(35), '3.5');
  assert.equal(formatSkeins(40), '4');
  assert.equal(formatSkeins(5), '0.5');
  assert.equal(tenthsForMetres(1000, 200), 50);
  assert.equal(tenthsForMetres(1010, 200), 51);
  assert.equal(tenthsForMetres(600, 200), 30); // no float creep
  assert.equal(tenthsForMetres(100, null), null);
  assert.equal(tenthsForMetres(-1, 200), null);
  assert.equal(metresFor(35, 200), 700);
  assert.equal(metresFor(35, null), null);
  assert.equal(sameDyeLot('ab 12', ' AB 12 '), true);
  assert.equal(sameDyeLot('', ''), false);
});
