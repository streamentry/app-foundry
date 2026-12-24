import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayOf } from '../src/domain/dates.ts';
import { EMPTY_LOG, LINES, planNudge, settleNudges } from '../src/domain/nudges.ts';
import { at, farmOf, pick, send } from './kit.mjs';

const ALL = { unsent: true, bed: true, week: true, hour: 7 };
const UNITS = { weight: 'kg', length: 'm' };
const plan = (farm, now, extra = {}) =>
  planNudge({ farm, prefs: ALL, now, lastOpenAt: now, log: EMPTY_LOG, units: UNITS, ...extra });
const hourOf = (ms) => new Date(ms).getHours();

test('every trigger has at least six different lines', () => {
  for (const kind of ['unsent', 'bed', 'week']) {
    assert.ok(LINES[kind].length >= 6, kind);
    assert.equal(new Set(LINES[kind]).size, LINES[kind].length, kind);
  }
});

test('nothing recorded, nothing to say', () => {
  assert.equal(plan(farmOf(), at('2026-07-15', 10)), null);
});

test('a lot with weight left is mentioned the next morning, by code and amount', () => {
  const f = pick(farmOf(), '2026-07-15', 'carrot', 'b1', 13_000);
  const n = plan(f, at('2026-07-15', 16), { prefs: { ...ALL, week: false } });
  assert.equal(n.kind, 'unsent');
  assert.equal(dayOf(n.at), '2026-07-16');
  assert.equal(hourOf(n.at), 7);
  assert.match(n.body, /CAR-0715/);
  assert.match(n.body, /11\.2 kg/);
  assert.ok(!/[{}]/.test(n.title + n.body), 'no unfilled blanks');
});

test('it is not mentioned once the lot is sent', () => {
  let f = pick(farmOf(), '2026-07-15', 'carrot', 'b1', 13_000);
  f = send(f, '2026-07-15', 'carrot', 'market', 11_200);
  assert.equal(plan(f, at('2026-07-15', 16), { prefs: { ...ALL, week: false } }), null);
});

test('each kind can be switched off', () => {
  const f = pick(farmOf(), '2026-07-15', 'carrot', 'b1', 13_000);
  const off = { unsent: false, bed: false, week: false, hour: 7 };
  assert.equal(plan(f, at('2026-07-15', 16), { prefs: off }), null);
  const weekOnly = plan(f, at('2026-07-15', 16), { prefs: { ...off, week: true } });
  assert.equal(weekOnly.kind, 'week');
});

test('the weekly note comes on Monday with the total and the leading crop', () => {
  let f = farmOf();
  f = pick(f, '2026-07-14', 'carrot', 'b1', 31_800);
  f = pick(f, '2026-07-15', 'kale', 'b2', 11_800);
  f = send(f, '2026-07-14', 'carrot', 'market', 30_000);
  f = send(f, '2026-07-15', 'kale', 'box', 10_000);
  const n = plan(f, at('2026-07-16', 10));
  assert.equal(n.kind, 'week');
  assert.equal(dayOf(n.at), '2026-07-20');
  assert.equal(new Date(n.at).getDay(), 1);
  assert.match(n.body, /40 kg/);
  assert.match(n.body, /carrot/);
  // A week with nothing weighed gets no note.
  assert.equal(plan(f, at('2026-07-21', 10)), null);
});

test('a bed past its usual gap is planned for the day it becomes overdue', () => {
  let f = farmOf();
  for (const day of ['2026-07-01', '2026-07-04', '2026-07-08', '2026-07-11']) {
    f = pick(f, day, 'kale', 'b2', 5800);
    f = send(f, day, 'kale', 'box', 4000);
  }
  const n = plan(f, at('2026-07-12', 10), { prefs: { ...ALL, week: false } });
  assert.equal(n.kind, 'bed');
  assert.equal(dayOf(n.at), '2026-07-17');
  assert.match(n.body, /Bed b2/);
  assert.match(n.body, /6 days/);
});

test('never in quiet hours, whatever hour was saved', () => {
  const f = pick(farmOf(), '2026-07-15', 'carrot', 'b1', 13_000);
  for (const hour of [0, 3, 23, 99, -1, 6.5]) {
    const n = plan(f, at('2026-07-15', 16), { prefs: { ...ALL, hour } });
    assert.ok(hourOf(n.at) >= 6 && hourOf(n.at) <= 20, `hour ${hour} gave ${hourOf(n.at)}`);
  }
});

test('at most one a day, and at least two days after the last one', () => {
  const f = pick(farmOf(), '2026-07-15', 'carrot', 'b1', 13_000);
  const log = { ...EMPTY_LOG, history: [{ kind: 'unsent', line: 0, at: at('2026-07-15', 7) }] };
  const n = plan(f, at('2026-07-15', 16), { log, prefs: { ...ALL, week: false } });
  assert.equal(dayOf(n.at), '2026-07-17');
});

test('ignored notes come less often, up to a longest wait', () => {
  const f = pick(farmOf(), '2026-07-15', 'carrot', 'b1', 13_000);
  const last = { kind: 'unsent', line: 0, at: at('2026-07-15', 7) };
  const prefs = { ...ALL, week: false };
  const once = plan(f, at('2026-07-15', 16), {
    log: { planned: null, history: [last], ignored: 1 },
    prefs,
  });
  assert.equal(dayOf(once.at), '2026-07-19');
  const twice = plan(f, at('2026-07-15', 16), {
    log: { planned: null, history: [last], ignored: 2 },
    prefs,
  });
  assert.equal(dayOf(twice.at), '2026-07-23');
  // The review of 2026-12-24 found that stopping for good left the switches on and the notes dead. The wait
  // now tops out at 16 days; three weeks without opening the app is what silences them.
  const f2 = pick(f, '2026-07-29', 'carrot', 'b1', 13_000);
  for (const ignored of [3, 7]) {
    const n = plan(f2, at('2026-07-15', 16), {
      log: { planned: null, history: [last], ignored },
      prefs,
    });
    assert.equal(dayOf(n.at), '2026-07-31');
  }
});

test('after three weeks without opening the app it goes silent', () => {
  // Weighed by someone else on a shared device, say: the log is fresh but this app was not opened.
  const f = pick(farmOf(), '2026-07-28', 'carrot', 'b1', 13_000);
  const prefs = { ...ALL, week: false };
  assert.ok(plan(f, at('2026-08-04', 10), { lastOpenAt: at('2026-07-15', 16), prefs }));
  assert.equal(plan(f, at('2026-08-05', 10), { lastOpenAt: at('2026-07-15', 16), prefs }), null);
});

test('the same line is never used twice running', () => {
  const prefs = { ...ALL, week: false };
  let log = EMPTY_LOG;
  let now = at('2026-07-15', 16);
  const seen = [];
  for (let i = 0; i < 8; i += 1) {
    // A new lot each time, so there is always a fresh one to mention.
    const f = pick(farmOf(), dayOf(now), 'carrot', 'b1', 13_000);
    const n = plan(f, now, { log, prefs });
    seen.push(n.line);
    // Delivered, then the owner opens the app.
    now = n.at + 3_600_000;
    log = settleNudges({ ...log, planned: n }, now, { opened: true, held: false });
  }
  for (let i = 1; i < seen.length; i += 1) assert.notEqual(seen[i], seen[i - 1]);
  assert.equal(new Set(seen).size, LINES.unsent.length);
});

test('settling counts a delivered note as ignored until the app is opened', () => {
  const planned = { kind: 'bed', line: 2, at: at('2026-07-16', 7), title: 't', body: 'b' };
  const before = settleNudges({ ...EMPTY_LOG, planned }, at('2026-07-16', 6), {
    opened: false,
    held: false,
  });
  assert.equal(before.planned, planned, 'not yet due');
  const due = settleNudges({ ...EMPTY_LOG, planned }, at('2026-07-16', 8), {
    opened: false,
    held: false,
  });
  assert.equal(due.planned, null);
  assert.equal(due.ignored, 1);
  assert.deepEqual(due.history, [{ kind: 'bed', line: 2, at: planned.at }]);
  const opened = settleNudges(due, at('2026-07-16', 9), { opened: true, held: false });
  assert.equal(opened.ignored, 0);
  const late = settleNudges(due, at('2026-07-20', 9), { opened: true, held: false });
  assert.equal(late.ignored, 0, 'opening days later takes one off the count');
  const stuck = settleNudges({ ...due, ignored: 3 }, at('2026-07-20', 9), {
    opened: true,
    held: false,
  });
  assert.equal(stuck.ignored, 2);
});

test('a note that fell due over the open app was never shown and does not count', () => {
  const planned = { kind: 'bed', line: 2, at: at('2026-07-16', 7), title: 't', body: 'b' };
  const held = settleNudges({ ...EMPTY_LOG, planned }, at('2026-07-16', 7, 1), {
    opened: false,
    held: true,
  });
  assert.deepEqual(held, EMPTY_LOG);
});

test('history stays short', () => {
  let log = EMPTY_LOG;
  for (let i = 0; i < 30; i += 1) {
    const planned = {
      kind: 'week',
      line: i % 6,
      at: at('2026-07-01', 7) + i * 86_400_000,
      title: 't',
      body: 'b',
    };
    log = settleNudges({ ...log, planned }, planned.at + 1, { opened: false, held: false });
  }
  assert.equal(log.history.length, 12);
});

test('a lot left for more than two weeks is history, not a reminder', () => {
  const f = pick(farmOf(), '2026-07-01', 'carrot', 'b1', 13_000);
  const prefs = { ...ALL, week: false, bed: false };
  assert.ok(plan(f, at('2026-07-14', 10), { prefs }));
  assert.equal(plan(f, at('2026-07-15', 10), { prefs }), null);
});
