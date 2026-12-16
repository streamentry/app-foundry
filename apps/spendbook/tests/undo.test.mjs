import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_EXPENSES, makeExpense } from '../src/domain.ts';
import { UNDO_MS, restoreRemoved } from '../src/undo.ts';

const ex = (id, minor = 100, note = '') => makeExpense(id, '2026-12-14', minor, 'food', note);
const ids = (list) => list.map((e) => e.id);
const set = (...xs) => new Set(xs);

test('undo window is ten seconds', () => {
  assert.equal(UNDO_MS, 10_000);
});

test('a single delete is restored at its original position', () => {
  const snapshot = [ex('a'), ex('b'), ex('c')];
  const current = [ex('a'), ex('c')];
  assert.deepEqual(ids(restoreRemoved(current, snapshot, set('b'))), ['a', 'b', 'c']);
});

test('deleting everything and undoing restores the original order', () => {
  const snapshot = [ex('c'), ex('a'), ex('b')];
  assert.deepEqual(ids(restoreRemoved([], snapshot, set('c', 'a', 'b'))), ['c', 'a', 'b']);
});

test('an edit made after the delete is kept, the current version wins', () => {
  const snapshot = [ex('a', 100), ex('b', 200)];
  const current = [ex('a', 999, 'edited')];
  const out = restoreRemoved(current, snapshot, set('b'));
  assert.deepEqual(ids(out), ['a', 'b']);
  assert.equal(out[0].minor, 999);
  assert.equal(out[0].note, 'edited');
  assert.equal(out[1].minor, 200);
});

test('an expense added after the delete is appended at the end', () => {
  const snapshot = [ex('a'), ex('b')];
  const current = [ex('a'), ex('new')];
  assert.deepEqual(ids(restoreRemoved(current, snapshot, set('b'))), ['a', 'b', 'new']);
});

test('an item removed some other way is not resurrected', () => {
  const snapshot = [ex('a'), ex('b'), ex('c')];
  const current = [ex('a')];
  assert.deepEqual(ids(restoreRemoved(current, snapshot, set('b'))), ['a', 'b']);
  assert.deepEqual(ids(restoreRemoved(current, snapshot, set('b', 'c'))), ['a', 'b', 'c']);
});

test('no duplicate ids when a removed id already reappeared in current', () => {
  const snapshot = [ex('a'), ex('b')];
  const current = [ex('b', 555), ex('a')];
  const out = restoreRemoved(current, snapshot, set('b'));
  assert.deepEqual(ids(out), ['a', 'b']);
  assert.equal(new Set(ids(out)).size, out.length);
  assert.equal(out[1].minor, 555);
});

test('duplicate ids inside inputs never produce duplicates in the result', () => {
  const snapshot = [ex('a'), ex('a')];
  const current = [ex('a'), ex('a')];
  assert.deepEqual(ids(restoreRemoved(current, snapshot, set('a'))), ['a']);
});

test('the result is capped at MAX_EXPENSES, keeping the first entries', () => {
  const snapshot = [];
  for (let i = 0; i < MAX_EXPENSES; i += 1) snapshot.push(ex(`s${i}`, 1));
  const out = restoreRemoved([...snapshot, ex('new1'), ex('new2')], snapshot, set());
  assert.equal(out.length, MAX_EXPENSES);
  assert.equal(out[0].id, 's0');
  assert.equal(out[MAX_EXPENSES - 1].id, `s${MAX_EXPENSES - 1}`);
  assert.ok(!ids(out).includes('new1'), 'entries past the cap are dropped');
  const undone = restoreRemoved(snapshot.slice(1), snapshot, set('s0'));
  assert.equal(undone.length, MAX_EXPENSES);
  assert.equal(undone[0].id, 's0');
});

test('inputs are never mutated', () => {
  const snapshot = Object.freeze([ex('a'), ex('b')]);
  const current = Object.freeze([ex('a', 7), ex('c')]);
  const removed = new Set(['b']);
  const before = JSON.stringify([snapshot, current, [...removed]]);
  restoreRemoved(current, snapshot, removed);
  assert.equal(JSON.stringify([snapshot, current, [...removed]]), before);
});
