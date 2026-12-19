import test from 'node:test';
import assert from 'node:assert/strict';
import { makeExpense } from '../src/domain.ts';
import { pickLabel, recentPicks } from '../src/recent.ts';

const ex = (id, day, minor, category = 'food', note = '') => makeExpense(id, day, minor, category, note);

test('no expenses, no picks', () => {
  assert.deepEqual(recentPicks([]), []);
});

test('identical combinations collapse to one pick', () => {
  const list = [ex('1', '2026-12-01', 450, 'food', 'coffee'), ex('2', '2026-12-05', 450, 'food', 'coffee'), ex('3', '2026-12-06', 451, 'food', 'coffee')];
  assert.deepEqual(recentPicks(list), [
    { category: 'food', note: 'coffee', minor: 451 },
    { category: 'food', note: 'coffee', minor: 450 },
  ]);
  assert.equal(recentPicks([ex('1', '2026-12-01', 450, 'food', 'a'), ex('2', '2026-12-02', 450, 'home', 'a')]).length, 2, 'category is part of the key');
});

test('newest day first, and later in the array first within a day', () => {
  const list = [
    ex('1', '2026-12-01', 100, 'food', 'old'),
    ex('2', '2026-12-10', 200, 'fun', 'first of day'),
    ex('3', '2026-12-10', 300, 'bills', 'second of day'),
    ex('4', '2026-12-09', 400, 'health', 'earlier'),
  ];
  assert.deepEqual(recentPicks(list).map((p) => p.note), ['second of day', 'first of day', 'earlier', 'old']);
});

test('limit is respected and zero or negative limits return nothing', () => {
  const list = [ex('1', '2026-12-01', 100, 'food', 'a'), ex('2', '2026-12-02', 200, 'food', 'b'), ex('3', '2026-12-03', 300, 'food', 'c')];
  assert.deepEqual(recentPicks(list, 2).map((p) => p.note), ['c', 'b']);
  assert.equal(recentPicks(list).length, 3, 'default limit is 4');
  assert.deepEqual(recentPicks(list, 0), []);
  assert.deepEqual(recentPicks(list, -3), []);
});

test('the input array is not mutated', () => {
  const list = [ex('1', '2026-12-10', 100, 'food', 'a'), ex('2', '2026-12-01', 200, 'food', 'b')];
  const before = list.map((e) => e.id);
  const snapshot = JSON.stringify(list);
  recentPicks(list);
  assert.deepEqual(list.map((e) => e.id), before);
  assert.equal(JSON.stringify(list), snapshot);
});

test('label is the note, or the category name when there is no note', () => {
  assert.equal(pickLabel({ category: 'transport', note: 'Bus pass', minor: 500 }), 'Bus pass');
  assert.equal(pickLabel({ category: 'transport', note: '', minor: 500 }), 'Travel');
  assert.equal(pickLabel({ category: 'bills', note: '   ', minor: 500 }), 'Bills');
});
