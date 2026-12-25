import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTimeline, changeBefore, pairSeconds, verdict } from '../src/domain/timeline.ts';
import { HOUSE, act, pause, recital } from './kit.mjs';

const gaps = (items) => buildTimeline(items, HOUSE).rows.map((r) => r.change.seconds);
const whys = (items) => buildTimeline(items, HOUSE).rows.map((r) => r.change.why);

test('the change comes from the setups before and after', () => {
  const items = [
    act('a'),
    act('b'),
    act('c', { setupId: 'violin' }),
    act('d', { setupId: 'cello' }),
    act('e'),
  ];
  assert.deepEqual(gaps(items), [0, 20, 60, 90, 120]);
  assert.deepEqual(whys(items), ['first', 'same', 'pair', 'other', 'pair']);
  const { from, to } = changeBefore(items, 2, HOUSE);
  assert.deepEqual([from, to], ['piano', 'violin']);
});

test('a pair counts in both directions', () => {
  assert.equal(pairSeconds(HOUSE, 'piano', 'cello'), 120);
  assert.equal(pairSeconds(HOUSE, 'cello', 'piano'), 120);
  assert.equal(pairSeconds(HOUSE, 'violin', 'cello'), 90);
});

test('an own change wins over the table, zero and first place included', () => {
  assert.deepEqual(
    gaps([act('a', { change: 30 }), act('b', { setupId: 'cello', change: 0 })]),
    [30, 0],
  );
  assert.deepEqual(whys([act('a'), act('b', { change: 15 })]), ['first', 'own']);
});

test('an interval hides the change behind it, as far as it is long enough', () => {
  const across = (kind, seconds) =>
    gaps([act('a'), pause('i', kind, seconds), act('b', { setupId: 'cello' })]);
  assert.deepEqual(across('interval', 900), [0, 0, 20]);
  assert.deepEqual(across('interval', 60), [0, 0, 60], '120 s less the 60 that were hidden');
  assert.deepEqual(across('awards', 900), [0, 20, 120], 'people stand on the stage');
  assert.deepEqual(gaps([pause('w', 'welcome', 120), act('a')]), [0, 20]);
});

test('starts add up, and the parts add up to the whole', () => {
  const t = buildTimeline(
    [act('a', { seconds: 100 }), act('b', { seconds: 200 }), pause('i', 'interval', 600)],
    HOUSE,
  );
  assert.deepEqual(
    t.rows.map((r) => [r.at, r.end]),
    [
      [0, 100],
      [120, 320],
      [320, 920],
    ],
  );
  assert.deepEqual([t.playing, t.changing, t.resting, t.seconds], [300, 20, 600, 920]);
});

test('an act without a length is counted at the guess and said to be one', () => {
  const t = buildTimeline([act('a', { seconds: null }), act('b')], HOUSE);
  assert.deepEqual(
    [t.guesses, t.rows[0].guessed, t.rows[0].seconds, t.seconds],
    [1, true, 180, 380],
  );
});

test('an empty programme has no length', () => {
  const t = buildTimeline([], HOUSE);
  assert.deepEqual([t.seconds, t.rows.length], [0, 0]);
});

test('the verdict against the target, rounded so that it never flatters', () => {
  const items = [act('a', { seconds: 6421 })];
  const at = (target) => verdict(recital(items, { target }), buildTimeline(items, HOUSE));
  assert.deepEqual(at(null), { end: 900 + 108, over: null });
  assert.deepEqual(at(1000), { end: 1008, over: 8 });
  assert.deepEqual(at(1008), { end: 1008, over: 0 });
  assert.deepEqual(at(1010), { end: 1008, over: -2 });
});

test('a programme that runs past midnight', () => {
  const items = [act('a', { seconds: 3600 }), act('b', { seconds: 3580 })];
  const late = recital(items, { start: 23 * 60, target: 30 });
  assert.deepEqual(verdict(late, buildTimeline(items, HOUSE)), { end: 1500, over: 30 });
});
