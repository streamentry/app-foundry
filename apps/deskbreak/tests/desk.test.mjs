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
      if (area) assert.equal(a[0], area - 1);
      assert.equal(new Set(a).size, secs / 30);
      assert.ok(a.every((i) => i >= 0 && i < 6));
    }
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
