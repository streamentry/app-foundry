import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asClosed, check, finish, firstTime, onBoard, resume, startClosing } from '../src/domain/closing.ts';
import { closeDay, setDone, startPlan } from '../src/domain/truck.ts';
import { item, market, night, truckOf } from './kit.mjs';

const plan = (p = market) => setDone(startPlan(truckOf(item('a'), item('b')), { id: 'p', date: '2026-06-01', pitchId: p.id, expected: 200, start: p.start, end: p.end }, 0), 'p', 'a', true);
const day = plan().days[0];
const a = day.lines[0];
const ans = (o) => ({ how: null, left: '', kept: null, old: null, soldAt: 800, ...o });

test('nothing is assumed: an untouched count has no results', () => {
  const f = finish(day, startClosing(day));
  assert.deepEqual([f.actual, f.missing, Object.keys(f.outs)], [null, 1, ['b']], 'b was never made, so it needs no answer');
  assert.deepEqual(onBoard(day).map((l) => l.itemId), ['a']);
});
test('each answer becomes a result or says what is missing', () => {
  assert.deepEqual(check(day, a, ans({ how: 'even' })).out, { left: 0, soldAt: null, kept: false, old: false });
  assert.deepEqual(check(day, a, ans({ how: 'out' })).out, { left: 0, soldAt: 800, kept: false, old: false });
  assert.equal(check(day, a, ans({ how: 'out', soldAt: null })).ok, false, 'a time is never filled in');
  assert.deepEqual(check(day, a, ans({ how: 'left', left: '2.5', kept: true })).out, { left: 2500, soldAt: null, kept: true, old: false });
  assert.deepEqual(check(day, a, ans({ how: 'left', left: '0' })).out, { left: 0, soldAt: null, kept: false, old: false }, 'none left needs no keep or bin');
  assert.equal(check(day, a, ans({ how: 'left', left: '2' })).why, 'Kept or binned?');
  assert.equal(check(day, a, ans({ how: 'left', left: '11', kept: true })).why, 'More left than you had.');
  assert.equal(check(day, a, ans({ how: 'left', left: '', kept: true })).ok, false);
  assert.equal(check(day, a, ans({ how: 'out', soldAt: 100 })).ok, false);
});
test('kept leftovers with some from before ask whether the old ones are gone', () => {
  const mixed = { ...a, have: 1000, haveFrom: '2026-05-31' };
  assert.equal(check(day, mixed, ans({ how: 'left', left: '10.5', kept: true, old: false })).out.old, true, 'more than was made');
  assert.match(check(day, mixed, ans({ how: 'left', left: '1', kept: true })).why, /older/);
  assert.equal(check(day, mixed, ans({ how: 'left', left: '1', kept: true, old: true })).out.old, true);
  assert.equal(check(day, mixed, ans({ how: 'left', left: '1', kept: false })).ok, true);
  assert.equal(check(day, { ...mixed, make: 0, done: false }, ans({ how: 'left', left: '1', kept: true })).out.old, true, 'nothing new was made');
});
test('the time offered first is inside the service, over midnight too', () => {
  for (const p of [market, night, { ...market, end: 670 }, { ...night, start: 1430, end: 5 }]) {
    const d = plan(p).days[0];
    assert.equal(check(d, d.lines[0], { ...startClosing(d).answers.a, how: 'out', soldAt: firstTime(d) }).ok, true, `${p.start}-${p.end}`);
  }
});
test('a half-finished count comes back, for the same day only', () => {
  const c = { ...startClosing(day), customers: '180', answers: { a: ans({ how: 'left', left: '3', kept: false }), b: ans() } };
  assert.deepEqual(resume(day, JSON.stringify(c)).answers.a, c.answers.a);
  assert.equal(resume(day, JSON.stringify(c)).customers, '180');
  assert.deepEqual(resume({ ...day, id: 'q' }, JSON.stringify(c)), startClosing({ ...day, id: 'q' }));
  for (const raw of ['x', 'null', '{}', '{"dayId":"p","answers":{"a":{"how":7,"soldAt":-4,"left":5}}}']) assert.deepEqual(resume(day, raw), startClosing(day), raw);
});
test('correcting a closed day starts from what was recorded', () => {
  const t = plan();
  const closed = closeDay(t, 'p', { actual: 90, end: 880, made: [], outs: { a: { left: 2500, soldAt: null, kept: true }, b: { left: 0, soldAt: null, kept: false } } }, 1, 0).days[0];
  const f = finish(closed, startClosing(closed));
  assert.deepEqual([f.actual, f.missing, f.outs.a.left, f.outs.a.kept, startClosing(closed).end], [90, 0, 2500, true, 880]);
});
test('an item marked as made while closing needs an answer', () => {
  const c = { ...startClosing(day), made: ['b'] };
  assert.deepEqual(onBoard(asClosed(day, c)).map((l) => l.itemId), ['a', 'b']);
  assert.equal(finish(day, c).missing, 2);
});

test('changing the plan after a half-finished count uses the new hours', () => {
  const c = { ...startClosing(day), customers: '5', end: 840 };
  assert.equal(resume(day, JSON.stringify(c)).end, 840, 'same plan: the owner changed it');
  const later = resume({ ...day, end: 1080 }, JSON.stringify(c));
  assert.deepEqual([later.end, later.customers], [1080, '5']);
});
