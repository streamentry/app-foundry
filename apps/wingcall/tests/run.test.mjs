import assert from 'node:assert/strict';
import { test } from 'node:test';
import { momentOf } from '../src/domain/days.ts';
import * as run from '../src/domain/run.ts';
import { readRecital } from '../src/domain/read.ts';
import { report } from '../src/domain/report.ts';
import { DAY, HOUSE, act, frozen, ids, pause, recital } from './kit.mjs';

const ZERO = momentOf(DAY, 15 * 60);
const s = (n) => ZERO + n * 1000;
/** Four piano acts of three minutes: they begin at 0, 200, 400 and 600 and the last ends at 780. */
const show = () => frozen(recital([act('a'), act('b'), act('c'), act('d')]));
const live = (r, t) => run.live(r, HOUSE, s(t));

test('before it begins, the plan is the forecast, and a late start is already drift', () => {
  const early = live(show(), -600);
  assert.deepEqual([early.phase, early.nextId, early.drift], ['before', 'a', 0]);
  assert.equal(early.end, s(780));
  assert.equal(live(show(), 240).drift, 240);
});

test('one button: start, finish, start', () => {
  let r = run.start(show(), HOUSE, s(60));
  assert.deepEqual(
    [live(r, 60).phase, live(r, 60).nowId, live(r, 60).nextId],
    ['playing', 'a', 'b'],
  );
  assert.equal(live(r, 60).drift, 60);
  r = run.finish(r, s(240));
  assert.deepEqual(
    [live(r, 240).phase, live(r, 240).nowId, live(r, 240).nextId],
    ['between', null, 'b'],
  );
  r = run.start(r, HOUSE, s(260));
  assert.deepEqual(r.run.marks, [
    { itemId: 'a', from: s(60), to: s(240) },
    { itemId: 'b', from: s(260), to: null },
  ]);
});

test('an act that overruns pushes everything after it, second by second', () => {
  const r = run.start(show(), HOUSE, s(0));
  assert.deepEqual([live(r, 100).drift, live(r, 100).left], [0, 80]);
  assert.deepEqual([live(r, 240).drift, live(r, 240).left], [60, -60]);
  assert.deepEqual(
    live(r, 240).calls.map((c) => [c.itemId, c.at]),
    [
      ['b', s(260)],
      ['c', s(460)],
      ['d', s(660)],
    ],
  );
  assert.equal(live(r, 240).end, s(840));
});

test('a short act wins time back, and dawdling between acts loses it', () => {
  const r = run.finish(run.start(show(), HOUSE, s(0)), s(120));
  assert.equal(live(r, 120).drift, -60);
  assert.equal(live(r, 140).drift, -60, 'still walking on');
  assert.equal(live(r, 300).drift, 100);
});

test('the wings: the act after the next one, and whoever is due within the call', () => {
  const r = run.start(show(), HOUSE, s(0));
  assert.deepEqual(live(r, 0).wings, ['c', 'd'], 'c at 400 s, d at 600 s: both within ten minutes');
  const long = recital([
    act('a', { seconds: 900 }),
    act('b', { seconds: 900 }),
    act('c'),
    act('d'),
  ]);
  assert.deepEqual(live(run.start(long, HOUSE, s(0)), 0).wings, ['c'], 'always at least one');
  const broken = recital([act('a'), act('b'), pause('i'), act('c')]);
  assert.deepEqual(
    live(run.start(broken, HOUSE, s(0)), 0).wings,
    ['c'],
    'an interval waits nowhere',
  );
});

test('skipping: the act is left out of the forecast and the setup before it counts', () => {
  const items = [act('a'), act('b', { setupId: 'cello' }), act('c')];
  let r = run.finish(run.start(recital(items), HOUSE, s(0)), s(180));
  assert.equal(live(r, 180).calls[0].at, s(300));
  r = run.skip(r, HOUSE, s(180));
  assert.deepEqual([live(r, 180).nextId, live(r, 180).calls[0].at], ['c', s(200)]);
  assert.ok(live(r, 180).drift < 0);
});

test('somebody is late: their act goes one place down, and only what is still to come moves', () => {
  let r = run.start(show(), HOUSE, s(0));
  r = run.later(r);
  assert.equal(ids(r.items), 'a c b d');
  assert.equal(live(r, 0).nextId, 'c');
  r = run.finish(r, s(180));
  for (let i = 0; i < 2; i += 1) r = run.finish(run.start(r, HOUSE, s(200)), s(210));
  r = run.start(r, HOUSE, s(220));
  assert.equal(run.later(r), r, 'nothing left to swap');
});

test('a tap can be taken back, step by step to the beginning', () => {
  let r = run.finish(run.start(show(), HOUSE, s(0)), s(180));
  r = run.undo(r);
  assert.deepEqual(r.run.marks, [{ itemId: 'a', from: s(0), to: null }]);
  r = run.undo(r);
  assert.equal(r.run, null);
  assert.equal(run.undo(r), r);
  r = run.undo(run.skip(show(), HOUSE, s(0)));
  assert.equal(r.run, null);
});

test('the last finish ends the run by itself, and taking it back opens it again', () => {
  let r = recital([act('a'), act('b')]);
  for (const at of [0, 200]) r = run.finish(run.start(r, HOUSE, s(at)), s(at + 180));
  assert.deepEqual([r.run.endedAt, live(r, 999).phase, live(r, 999).drift], [s(380), 'done', 0]);
  assert.equal(run.undo(r).run.endedAt, null);
  assert.equal(run.toTheEnd(r), true);
});

test('taps out of turn change nothing', () => {
  const r = show();
  assert.equal(run.finish(r, s(0)), r);
  const on = run.start(r, HOUSE, s(0));
  assert.equal(run.start(on, HOUSE, s(5)), on);
  assert.equal(run.skip(on, HOUSE, s(5)), on, 'the one on stage cannot be skipped');
  assert.equal(run.start(recital([]), HOUSE, s(0)).run, null);
});

test('a clock that was set back never gives an act a negative length', () => {
  const r = run.finish(run.start(show(), HOUSE, s(100)), s(40));
  assert.deepEqual(r.run.marks[0], { itemId: 'a', from: s(100), to: s(100) });
});

test('it survives being killed: what was written is what goes on', () => {
  const r = run.start(run.finish(run.start(show(), HOUSE, s(0)), s(200)), HOUSE, s(230));
  const again = readRecital(JSON.parse(JSON.stringify(r)), HOUSE);
  assert.equal(again.ok, true);
  assert.deepEqual(again.value, r);
  assert.deepEqual(run.live(again.value, HOUSE, s(300)), live(r, 300));
  assert.equal(live(r, 300).drift, 30);
});

test('a rehearsal on another day is measured from its own start', () => {
  const day = -6 * 86_400;
  const r = run.start(show(), HOUSE, s(day));
  assert.deepEqual([r.run.rehearsal, r.run.zero, live(r, day).drift], [true, s(day), 0]);
  assert.equal(run.start(show(), HOUSE, s(3600)).run.rehearsal, false);
});

test('a run left open overnight is noticed, and closing it invents no time', () => {
  const r = run.start(show(), HOUSE, s(0));
  assert.equal(run.isStale(r, s(3600)), false);
  assert.equal(run.isStale(r, s(9 * 3600)), true);
  const closed = run.close(r, s(9 * 3600));
  assert.deepEqual(closed.run.marks[0], { itemId: 'a', from: s(0), to: null });
  assert.equal(closed.run.endedAt, s(0));
  assert.equal(run.toTheEnd(closed), false);
  const soon = run.close(run.start(show(), HOUSE, s(0)), s(90));
  assert.deepEqual([soon.run.marks[0].to, soon.run.endedAt], [s(90), s(90)]);
});

test('the plan in the run is the plan of the first tap, whatever is edited later', () => {
  const r = run.start(show(), HOUSE, s(0));
  assert.equal(r.run.planned, 780);
  assert.deepEqual(
    r.run.plan.map((p) => p.at),
    [0, 200, 400, 600],
  );
});

test('the report: planned against actual, act by act and in sum', () => {
  let r = recital([act('a'), act('b'), act('c')]);
  r = run.finish(run.start(r, HOUSE, s(60)), s(300)); // 240 instead of 180
  r = run.skip(r, HOUSE, s(300));
  r = run.finish(run.start(r, HOUSE, s(400)), s(560)); // 160 instead of 180
  const p = report(r);
  assert.deepEqual(
    p.rows.map((x) => [x.itemId, x.lateBy, x.actual, x.skipped]),
    [
      ['a', 60, 240, false],
      ['b', null, null, true],
      ['c', 0, 160, false],
    ],
  );
  assert.deepEqual([p.startedLate, p.endedLate], [60, -20]);
  assert.deepEqual(p.playing, { planned: 360, actual: 400 });
  assert.deepEqual(p.between, { actual: 100 });
  assert.deepEqual(
    p.longest.map((x) => x.itemId),
    ['a'],
  );
  assert.equal(report(show()), null);
});

test('a run hours before the printed time is a rehearsal; a late start of an hour is not', () => {
  const at = (t) => run.start(show(), HOUSE, s(t)).run;
  assert.deepEqual([at(-4 * 3600).rehearsal, at(-4 * 3600).zero], [true, s(-4 * 3600)]);
  assert.equal(at(-20 * 60).rehearsal, false);
  assert.equal(at(3600).rehearsal, false);
  assert.equal(at(5 * 3600).rehearsal, true);
  assert.deepEqual(
    [-4 * 3600, -1200, 5 * 3600].map((t) => run.offHours(show(), s(t))),
    [true, false, true],
  );
});
