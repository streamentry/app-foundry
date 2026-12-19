import test from 'node:test';
import assert from 'node:assert/strict';
import {
  defaults,
  schedule,
  untilTomorrow,
  routine,
  pause,
  left,
  stage,
  weekly,
  moves,
  cycle,
  cueAt,
  keyFraction,
  reviewDue,
} from '../src/core.ts';
const make = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const p = { ...defaults, enabled: true };
const morning = make(18, 8);
test('off by default, no invalid schedules', () => {
  for (const prefs of [
    defaults,
    { ...p, days: [] },
    { ...p, interval: 0 },
    { ...p, end: 9 },
    { ...p, end: 10 },
  ])
    assert.deepEqual(schedule(prefs, morning), []);
});
test('working week with lunch excluded and end exclusive', () => {
  const slots = schedule(p, morning);
  assert.deepEqual(
    slots.slice(0, 8),
    [10, 11, 13, 14, 15, 16, 17].map((h) => make(18, h)).concat(make(21, 10)),
  );
  assert.equal(slots.length, 48);
  assert.equal(new Set(slots).size, 48);
});
test('quiet periods, meeting ending between slots, Friday sign off', () => {
  assert.equal(schedule({ ...p, quietUntil: make(18, 10, 15) }, morning)[0], make(18, 11));
  assert.equal(schedule({ ...p, lastBreak: make(18, 10, 30) }, make(18, 10, 31))[0], make(18, 13));
  assert.equal(schedule({ ...p, quietUntil: untilTomorrow(morning) }, morning)[0], make(21, 10));
});
test('quarter offsets stay anchored across lunch', () => {
  assert.deepEqual(schedule({ ...p, interval: 45 }, morning).slice(0, 4), [
    make(18, 9, 45),
    make(18, 10, 30),
    make(18, 11, 15),
    make(18, 13, 30),
  ]);
});
test('no duplicate movements, chosen focus always first', () => {
  for (let area = 0; area <= 6; area++)
    for (const secs of [30, 60, 180]) {
      const a = routine(area, secs, 8);
      if (area) assert.equal(moves[a[0]].area, area - 1);
      assert.equal(new Set(a).size, secs / 30);
      assert.equal(new Set(a.map((i) => moves[i].area)).size, secs / 30);
      assert.ok(a.every((i) => i >= 0 && i < moves.length));
    }
});
test('a favorite area alternates its two moves between breaks', () => {
  for (let area = 1; area <= 6; area++) {
    const [a] = routine(area, 30, 4);
    const [b] = routine(area, 30, 5);
    assert.notEqual(a, b);
    assert.equal(moves[a].area, moves[b].area);
  }
});
test('every area has two calm, readable, looping demonstrations', () => {
  assert.equal(moves.length, 12);
  for (let area = 0; area < 6; area++) assert.equal(moves.filter((m) => m.area === area).length, 2);
  for (const m of moves) {
    const ms = cycle(m);
    assert.ok(ms >= 5000 && ms <= 12000, m.title + ' loop ' + ms);
    assert.ok(
      m.phases.every((p) => p.ms >= 500 && p.cue.length <= 16),
      m.title,
    );
    assert.ok(
      m.phases.some((p) => p.tap),
      m.title + ' has a haptic beat',
    );
    const end = m.phases.at(-1).to;
    // The loop restarts from `start`; the last beat must look the same (rolls use a 0..4 cycle).
    assert.ok(end === m.start || (m.title === 'Slow shoulder rolls' && end === 4), m.title);
    const k = keyFraction(m);
    assert.ok(k > 0 && k <= 1, m.title);
  }
});
test('cues follow the loop and wrap', () => {
  const turn = moves[0];
  assert.equal(turn.phases[cueAt(turn, 0)].cue, 'Turn left');
  assert.equal(turn.phases[cueAt(turn, 2500)].cue, 'Hold');
  assert.equal(turn.phases[cueAt(turn, 5000)].cue, 'Turn right');
  assert.equal(cueAt(turn, cycle(turn) + 10), 0);
  assert.equal(cueAt(turn, cycle(turn) - 1), turn.phases.length - 1);
});
test('review request waits for repeat use and respects its budget', () => {
  const day = 86400000;
  const t0 = make(1, 10);
  const two = [t0, t0 + day, t0 + day + 1000];
  const three = [...two, t0 + 2 * day];
  assert.equal(reviewDue([], null, '1.1.0', t0), false);
  assert.equal(reviewDue(two, null, '1.1.0', t0 + day), false);
  assert.equal(reviewDue(three, null, '1.1.0', t0 + 2 * day), true);
  const asked = { at: t0 + 2 * day, version: '1.1.0' };
  assert.equal(reviewDue([...three, t0 + 200 * day], asked, '1.1.0', t0 + 200 * day), false);
  assert.equal(reviewDue([...three, t0 + 50 * day], asked, '1.2.0', t0 + 50 * day), false);
  assert.equal(reviewDue(three, asked, '1.2.0', t0 + 200 * day), false);
  assert.equal(reviewDue([...three, t0 + 200 * day], asked, '1.2.0', t0 + 200 * day), true);
});
test('pausing freezes the clock across background time', () => {
  const s = { steps: [1, 3], anchor: 500, remaining: 60000 };
  assert.equal(stage(s, left(s, 30499)), 0);
  const stopped = pause(s, 30500);
  assert.equal(left(stopped, 999999), 30000);
  assert.equal(stage(stopped, 30000), 1);
  assert.equal(left({ ...stopped, anchor: 999999 }, 1029999), 0);
});
test('local completion window rolls over at midnight', () => {
  const a = weekly(make(18, 12), [
    make(11, 17),
    make(12, 1),
    make(17, 23, 59),
    make(18, 0),
    make(18, 7),
  ]);
  assert.deepEqual(
    a.map((v) => v.count),
    [1, 0, 0, 0, 0, 1, 2],
  );
});
test('DST changes do not move wall-clock slots', () => {
  const t = new Date(2026, 2, 7, 8).getTime();
  const list = schedule({ ...p, days: [0, 1, 2, 3, 4, 5, 6] }, t);
  assert.ok(list.every((x) => [10, 11, 13, 14, 15, 16, 17].includes(new Date(x).getHours())));
});
