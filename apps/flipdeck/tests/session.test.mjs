import test from 'node:test';
import assert from 'node:assert/strict';
import { startSession, currentId, isFinished, answerSession, undoSession } from '../src/session.ts';

const card = (id) => ({ id, front: 'x', back: 'y', due: '2026-12-14', interval: 0, ease: 2.5, reps: 0, lapses: 0, seen: false });

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

test('start: first id is current and session is unfinished; empty queue is finished', () => {
  const s = startSession(['a', 'b']);
  assert.equal(currentId(s), 'a');
  assert.equal(isFinished(s), false);
  const e = startSession([]);
  assert.equal(isFinished(e), true);
  assert.equal(currentId(e), null);
});

test('good moves on and counts; again requeues up to maxRequeues then stops', () => {
  let s = startSession(['a']);
  s = answerSession(s, card('a'), 'good', 2);
  assert.equal(s.counts.good, 1);
  assert.equal(isFinished(s), true);

  s = startSession(['a']);
  for (let i = 0; i < 3; i++) s = answerSession(s, card('a'), 'again', 2);
  assert.equal(s.counts.again, 3);
  assert.equal(s.queue.length, 3);
  assert.equal(s.requeues.a, 2);
  assert.equal(isFinished(s), true);
});

test('answer then undo restores the session and card for good', () => {
  const s0 = deepFreeze(startSession(['a', 'b']));
  const before = card('a');
  const s1 = answerSession(s0, before, 'good', 2);
  const u = undoSession(s1);
  assert.ok(u);
  assert.deepEqual(u.session, s0);
  assert.deepEqual(u.restore, before);
});

test('answer then undo restores the session and card for a requeuing again', () => {
  const s0 = deepFreeze(startSession(['a']));
  const before = card('a');
  const s1 = answerSession(s0, before, 'again', 2);
  assert.equal(s1.queue.length, 2);
  const u = undoSession(s1);
  assert.ok(u);
  assert.deepEqual(u.session, s0);
  assert.deepEqual(u.restore, before);
  assert.equal('a' in u.session.requeues, false);
});

test('undo twice after two answers returns to start; undo on fresh session is null', () => {
  const s0 = startSession(['a', 'b']);
  const s2 = answerSession(answerSession(s0, card('a'), 'good', 2), card('b'), 'easy', 2);
  const u1 = undoSession(s2);
  assert.ok(u1);
  const u2 = undoSession(u1.session);
  assert.ok(u2);
  assert.deepEqual(u2.session, s0);
  assert.equal(undoSession(s0), null);
});

test('answerSession ignores a non-current card and a finished session', () => {
  const s0 = startSession(['a', 'b']);
  assert.equal(answerSession(s0, card('b'), 'good', 2), s0);
  const done = answerSession(startSession(['a']), card('a'), 'good', 2);
  assert.equal(answerSession(done, card('a'), 'good', 2), done);
});

test('inputs are not mutated', () => {
  const s0 = deepFreeze(startSession(['a', 'b']));
  const c = deepFreeze(card('a'));
  const s1 = answerSession(s0, c, 'again', 2);
  assert.equal(s0.pos, 0);
  assert.equal(s0.queue.length, 2);
  assert.equal(s0.history.length, 0);
  const u = undoSession(s1);
  assert.ok(u);
  assert.equal(s1.queue.length, 3);
});
