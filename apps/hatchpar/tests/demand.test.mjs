import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carry, customersGuess, demandOf, learn, suggest } from '../src/domain/demand.ts';
import { startPlan } from '../src/domain/truck.ts';
import { item, night, serve, truckOf } from './kit.mjs';

const line = (over) => ({ itemId: 'a', name: 'a', unit: 'kg', have: 0, counted: false, haveFrom: null, suggested: 10000, make: 10000, custom: false, done: true, out: { left: 0, soldAt: null, kept: false }, ...over });
const day = (l, over = {}) => ({ id: 'd', date: '2026-06-01', pitchId: 'market', pitchName: 'M', start: 660, end: 900, expected: 100, actual: 100, closedAt: 1, lines: [l], ...over });

test('leftovers are what nobody asked for', () => {
  const l = line({ have: 2000, out: { left: 3000, soldAt: null, kept: true } });
  assert.deepEqual(demandOf(day(l), l), { asked: 9000, used: 9000, soldOut: false, capped: false });
});
test('an item that ran out halfway was wanted by twice as many', () => {
  const l = line({ out: { left: 0, soldAt: 780, kept: false } });
  assert.deepEqual(demandOf(day(l), l), { asked: 20000, used: 10000, soldOut: true, capped: false });
});
test('running out in the first minutes is capped at four times, and says so', () => {
  const l = line({ out: { left: 0, soldAt: 665, kept: false } });
  assert.deepEqual(demandOf(day(l), l), { asked: 40000, used: 10000, soldOut: true, capped: true });
});
test('a service over midnight counts time forward', () => {
  const l = line({ out: { left: 0, soldAt: 0, kept: false } });
  // 20:00 to 02:00, sold out at midnight: four of six hours.
  assert.equal(demandOf(day(l, { start: 1200, end: 120 }), l).asked, 15000);
});
test('what was not made, not offered or not closed teaches nothing', () => {
  const none = line({ done: false });
  assert.equal(demandOf(day(none), none), null);
  const open = line({ out: null });
  assert.equal(demandOf(day(open, { actual: null }), open), null);
});

test('the owner\'s guess is used until a day is closed', () => {
  const t = truckOf(item('a'));
  assert.deepEqual(learn(t, t.items[0], 'market'), { rate: 5000, source: 'guess', used: [], low: 5000, high: 5000 });
});
test('two days at this pitch beat days elsewhere', () => {
  let t = truckOf(item('a', { guess: 10000 }));
  t = serve(t, '2026-06-01', { pitch: night, outs: { a: { left: 8000 } } });
  assert.deepEqual([learn(t, t.items[0], 'market').source, learn(t, t.items[0], 'market').rate], ['all', 2000]);
  t = serve(t, '2026-06-02', { outs: { a: { left: 0 } } });
  assert.equal(learn(t, t.items[0], 'market').source, 'all');
  t = serve(t, '2026-06-03', { outs: { a: { left: 0 } } });
  const now = learn(t, t.items[0], 'market');
  assert.equal(now.source, 'pitch');
  assert.equal(now.used.length, 2);
});
test('newer days weigh more and only the last six count', () => {
  const of = (left) => line({ out: { left, soldAt: null, kept: false } });
  const lefts = [9500, 0, 0, 0, 0, 0, 5000];
  const t = { ...truckOf(item('a')), days: lefts.map((left, i) => day(of(left), { id: `d${i}`, date: `2026-06-0${i + 1}` })) };
  const l = learn(t, t.items[0], 'market');
  assert.equal(l.used.length, 6);
  assert.equal(l.low, 5000, 'the oldest day is out');
  assert.ok(l.rate < (5 * 10000 + 5000) / 6, 'the newest day pulls hardest');
});
test('sell-outs are counted so the owner can see why the number rose', () => {
  let t = truckOf(item('a', { guess: 10000 }));
  t = serve(t, '2026-06-01', { outs: { a: { soldAt: 780 } } });
  const l = learn(t, t.items[0], 'market');
  assert.equal(l.rate, 20000);
  assert.equal(l.used.filter((s) => s.soldOut).length, 1);
});
test('a plain average keeps selling out; the corrected one catches up', () => {
  // 200 kg-thousandths per customer are really wanted; the first guess is half of that.
  let t = truckOf(item('a', { guess: 10000, batch: 100 }));
  const wanted = 20000;
  for (let d = 1; d <= 2; d++) {
    const date = `2026-06-0${d}`;
    const plan = startPlan(t, { id: 'x', date, pitchId: 'market', expected: 100, start: 660, end: 900 }, 0).days.at(-1).lines[0];
    const share = Math.min(1, plan.make / wanted);
    t = serve(t, date, { outs: { a: share < 1 ? { soldAt: Math.round(660 + 240 * share) } : { left: plan.make - wanted } } });
  }
  const l = learn(t, t.items[0], 'market');
  assert.ok(Math.abs(l.rate - wanted) < 200, String(l.rate));
});

test('whole batches, less what is on hand, with the cushion on top', () => {
  assert.equal(suggest({ rate: 5000, expected: 180, cushion: 0, have: 0, batch: 2000 }), 10000);
  assert.equal(suggest({ rate: 5000, expected: 200, cushion: 10, have: 0, batch: 1000 }), 11000);
  assert.equal(suggest({ rate: 5000, expected: 200, cushion: 0, have: 4000, batch: 1000 }), 6000);
  assert.equal(suggest({ rate: 5000, expected: 200, cushion: 0, have: 20000, batch: 1000 }), 0);
  assert.equal(suggest({ rate: 0, expected: 200, cushion: 20, have: 1000, batch: 1000 }), 0);
  assert.equal(suggest({ rate: 0, expected: 200, cushion: 20, have: 0, batch: 1000 }), 1000, 'one batch, or it could never sell again');
});
test('float dust never adds a batch', () => {
  for (let n = 1; n <= 400; n++) assert.equal(suggest({ rate: 10 * n / 3 * 3, expected: 100, cushion: 0, have: 0, batch: 10 }), 10 * n);
});

test('kept leftovers carry over only as long as the item keeps', () => {
  const base = serve(truckOf(item('a', { guess: 10000, keeps: 1 })), '2026-06-01', { outs: { a: { left: 3000, kept: true } } });
  assert.deepEqual(carry(base, base.items[0], '2026-06-02'), { milli: 3000, from: '2026-06-01', late: false });
  assert.deepEqual(carry(base, base.items[0], '2026-06-03'), { milli: 3000, from: '2026-06-01', late: true });
  assert.equal(carry(base, base.items[0], '2026-05-31'), null, 'not backwards');
  const later = serve(base, '2026-06-02', { outs: { a: { left: 0 } } });
  assert.equal(carry(later, later.items[0], '2026-06-03'), null, 'the newest service decides');
});
test('binned leftovers never come back', () => {
  const t = serve(truckOf(item('a')), '2026-06-01', { outs: { a: { left: 1000, kept: false } } });
  assert.equal(carry(t, t.items[0], '2026-06-02'), null);
});

test('customers: the same weekday at this pitch, then the pitch, then nothing', () => {
  let t = truckOf(item('a'));
  assert.equal(customersGuess(t, 'market', '2026-06-06'), null);
  t = serve(t, '2026-06-03', { actual: 90 });
  assert.equal(customersGuess(t, 'market', '2026-06-06'), 90);
  t = serve(t, '2026-06-06', { actual: 200 });
  t = serve(t, '2026-06-10', { actual: 100 });
  assert.equal(customersGuess(t, 'market', '2026-06-13'), 200);
  assert.equal(customersGuess(t, 'market', '2026-06-17'), 95);
  assert.equal(customersGuess(t, 'night', '2026-06-13'), null);
});
