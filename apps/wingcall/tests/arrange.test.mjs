import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggest } from '../src/domain/arrange.ts';
import { runChecks } from '../src/domain/checks.ts';
import { buildTimeline } from '../src/domain/timeline.ts';
import { HOUSE, act, frozen, ids, pause, recital } from './kit.mjs';

const setups = (...names) => names.map((setupId, i) => act(`a${i}`, { setupId }));
const total = (items) => buildTimeline(items, HOUSE).seconds;
const clashes = (items) =>
  runChecks(recital(items), HOUSE).filter((c) =>
    ['straight', 'soon', 'accompanist'].includes(c.kind),
  ).length;

test('it groups by setup and says what that saves', () => {
  const items = frozen(setups('piano', 'cello', 'piano', 'cello', 'piano', 'cello'));
  const s = suggest(items, HOUSE);
  assert.equal(s.saved, total(items) - total(s.items));
  assert.equal(s.saved, 4 * 100, 'five changes of 120 become one, four become walks of 20');
  assert.deepEqual([s.before.changes, s.after.changes], [5, 1]);
  assert.deepEqual(ids([...s.items].sort((a, b) => (a.id < b.id ? -1 : 1))), ids(items));
});

test('the same programme gives the same suggestion', () => {
  const items = setups('violin', 'piano', 'cello', 'violin', 'piano', 'cello', 'violin', 'piano');
  const once = suggest(items, HOUSE);
  for (let i = 0; i < 3; i += 1) assert.deepEqual(suggest(structuredClone(items), HOUSE), once);
});

test('pinned acts and breaks stay in their places', () => {
  const items = setups('piano', 'cello', 'piano', 'cello', 'piano', 'cello', 'piano');
  items[1] = { ...items[1], pinned: true };
  items[6] = { ...items[6], pinned: true };
  items.splice(4, 0, pause('i', 'awards', 300));
  const s = suggest(items, HOUSE);
  assert.ok(s.saved > 0);
  for (const at of [1, 4, 7]) assert.equal(s.items[at].id, items[at].id);
  assert.equal(s.pinned, 2);
});

test('repeat performers are kept apart, also when that costs time', () => {
  const items = [
    act('a', { performers: ['Ada'] }),
    act('b', { performers: ['Ada'] }),
    act('c', { setupId: 'cello', seconds: 400 }),
    act('d'),
  ];
  const s = suggest(items, HOUSE);
  assert.equal(clashes(items), 1);
  assert.equal(clashes(s.items), 0);
  assert.deepEqual([s.before.clashes > 0, s.after.clashes], [true, 0]);
});

test('it never makes a new clash to save time', () => {
  const items = [
    act('a', { performers: ['Ada'] }),
    act('b', { setupId: 'cello', seconds: 600 }),
    act('c', { performers: ['Ada'] }),
    act('d', { setupId: 'cello', seconds: 600 }),
  ];
  assert.equal(clashes(items), 0);
  const s = suggest(items, HOUSE);
  if (s) assert.equal(clashes(s.items), 0);
});

test('nothing is suggested when nothing is better', () => {
  assert.equal(suggest(setups('piano', 'piano', 'cello'), HOUSE), null);
  assert.equal(suggest([], HOUSE), null);
  assert.equal(suggest([act('a')], HOUSE), null);
  const all = setups('piano', 'cello', 'piano').map((a) => ({ ...a, pinned: true }));
  assert.equal(suggest(all, HOUSE), null);
});

test('of two equal orders it takes the one closer to the teacher’s', () => {
  const items = setups('piano', 'piano', 'cello', 'piano', 'cello', 'cello');
  const s = suggest(items, HOUSE);
  assert.equal(s.after.changes, 1);
  assert.deepEqual([s.items[0].id, s.items[1].id], ['a0', 'a1']);
  assert.ok(s.moved <= 2, `moved ${s.moved}`);
});

test('forty acts are worked out quickly enough', () => {
  const names = ['piano', 'violin', 'cello'];
  const items = Array.from({ length: 40 }, (_, i) =>
    act(`a${i}`, { setupId: names[(i * 7) % 3], performers: [`P${i % 31}`] }),
  );
  const from = performance.now();
  const s = suggest(items, HOUSE);
  assert.ok(performance.now() - from < 1500);
  assert.ok(s.after.changes <= 4);
});

/** The same numbers in every run: no test here depends on chance. */
function dice(seed) {
  let x = seed;
  return (n) => {
    x = (x * 1_103_515_245 + 12_345) % 2_147_483_648;
    return Math.floor((x / 2_147_483_648) * n);
  };
}
function anyProgramme(seed) {
  const roll = dice(seed);
  return Array.from({ length: 4 + roll(14) }, (_, i) => {
    if (roll(9) === 0)
      return pause(`i${i}`, ['welcome', 'interval', 'awards', 'photo'][roll(4)], roll(8) * 60);
    return act(`a${i}`, {
      setupId: ['piano', 'violin', 'cello'][roll(3)],
      seconds: roll(8) === 0 ? null : 30 + roll(400),
      performers: roll(3) === 0 ? [`P${roll(5)}`, `P${roll(5)}`] : [`P${roll(7)}`],
      accompanist: roll(4) === 0 ? `P${roll(7)}` : '',
      change: roll(10) === 0 ? roll(60) : null,
      pinned: roll(6) === 0,
    });
  });
}

test('three hundred programmes: never worse, nothing lost, nothing pinned moved, and the figures are the real ones', () => {
  let better = 0;
  for (let seed = 1; seed <= 300; seed += 1) {
    const items = frozen(anyProgramme(seed));
    const s = suggest(items, HOUSE);
    if (!s) continue;
    better += 1;
    const [was, is] = [clashes(items), clashes(s.items)];
    const why = `seed ${seed}`;
    assert.ok(is < was || (is === was && total(s.items) < total(items)), why);
    assert.deepEqual([s.before.clashes, s.after.clashes], [was, is], why);
    assert.equal(s.saved, total(items) - total(s.items), why);
    assert.deepEqual(new Set(s.items), new Set(items), why);
    items.forEach((item, at) => {
      if (item.kind !== 'act' || item.pinned) assert.equal(s.items[at], item, why);
    });
    assert.equal(s.moved, s.items.filter((item, at) => item !== items[at]).length);
  }
  assert.ok(better > 200, `${better} suggestions`);
});
