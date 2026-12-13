import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS, clampMinutes, formatClock, formatMinutes, intervalMarks, makeEntry, parseLog, parseSettings,
  pause, progress, resume, sat, secondsLeft, startTimer, statsOf, tick,
} from '../src/domain.ts';

const T0 = 1_000_000_000_000;

test('minutes clamp to 1..180; clocks and durations format', () => {
  assert.equal(clampMinutes(0), 1); assert.equal(clampMinutes(999), 180); assert.equal(clampMinutes(12.4), 12);
  assert.equal(formatClock(600), '10:00'); assert.equal(formatClock(545), '9:05'); assert.equal(formatClock(3900), '1:05:00');
  assert.equal(formatClock(-4), '0:00'); assert.equal(formatClock(59.2), '1:00');
  assert.equal(formatMinutes(45), '45 min'); assert.equal(formatMinutes(90), '1 h 30 min'); assert.equal(formatMinutes(120), '2 h');
});

test('with preparation: prep counts down, then the session starts at the right moment', () => {
  let t = startTimer(T0, 10, 10);
  assert.equal(t.phase, 'prep'); assert.equal(secondsLeft(t, T0), 10);
  assert.equal(sat(t, T0 + 5000), 0, 'preparation is never counted as sitting');
  t = tick(t, T0 + 10_000);
  assert.equal(t.phase, 'running'); assert.equal(secondsLeft(t, T0 + 10_000), 600);
  assert.equal(sat(t, T0 + 10_000 + 60_000), 60);
  t = tick(t, T0 + 10_000 + 600_000);
  assert.equal(t.phase, 'done'); assert.equal(sat(t, T0 + 700_000), 600);
});

test('no preparation starts running at once', () => {
  const t = startTimer(T0, 5, 0);
  assert.equal(t.phase, 'running'); assert.equal(secondsLeft(t, T0), 300);
  assert.equal(tick(t, T0 + 299_000).phase, 'running');
  assert.equal(tick(t, T0 + 300_000).phase, 'done');
});

test('pause freezes the clock; resume continues from the same second', () => {
  let t = startTimer(T0, 10, 0);
  t = pause(t, T0 + 120_000);
  assert.equal(t.phase, 'paused'); assert.equal(secondsLeft(t, T0 + 999_999), 480);
  assert.equal(sat(t, T0 + 999_999), 120);
  t = resume(t, T0 + 500_000);
  assert.equal(t.phase, 'running'); assert.equal(secondsLeft(t, T0 + 500_000), 480);
  assert.equal(tick(t, T0 + 500_000 + 480_000).phase, 'done');
  assert.equal(pause(pause(t, T0 + 600_000), T0 + 700_000).pausedLeftMs, 380_000, 'pausing twice changes nothing');
});

test('pausing during preparation resumes into preparation', () => {
  let t = startTimer(T0, 10, 30);
  t = pause(t, T0 + 10_000);
  assert.equal(sat(t, T0 + 20_000), 0);
  t = resume(t, T0 + 50_000);
  assert.equal(t.phase, 'prep'); assert.equal(secondsLeft(t, T0 + 50_000), 20);
});

test('a long gap in the background still ends the session on time', () => {
  const t = startTimer(T0, 10, 0);
  assert.equal(tick(t, T0 + 3_600_000).phase, 'done');
  assert.equal(progress(startTimer(T0, 10, 0), T0 + 300_000), 0.5);
});

test('interval bells: evenly spaced, none at the start, none within 5 s of the end', () => {
  assert.deepEqual(intervalMarks(1200, 5), [300, 600, 900]);
  assert.deepEqual(intervalMarks(600, 5), [300]);
  assert.deepEqual(intervalMarks(900, 5), [300, 600], '900 is the end');
  assert.deepEqual(intervalMarks(1200, 0), []);
  assert.deepEqual(intervalMarks(300, 5), []);
});

test('log entries: short sits are not recorded; stats cover today, 7 days and the streak', () => {
  assert.equal(makeEntry('a', '2026-12-14', 20, false), null);
  assert.equal(makeEntry('a', 'nope', 600, true), null);
  const log = [
    makeEntry('1', '2026-12-14', 600, true), makeEntry('2', '2026-12-14', 300, false),
    makeEntry('3', '2026-12-13', 1200, true), makeEntry('4', '2026-12-12', 900, true),
    makeEntry('5', '2026-12-07', 3000, true), makeEntry('6', '2026-12-08', 600, true),
  ];
  const s = statsOf(log, '2026-12-14');
  assert.deepEqual(s, { sessionsToday: 2, minutesToday: 15, minutesWeek: 15 + 20 + 15 + 10, streak: 3, sessionsTotal: 6 });
  assert.equal(statsOf(log.slice(2, 4), '2026-12-14').streak, 2, 'streak is alive until a day is missed');
  assert.equal(statsOf([], '2026-12-14').streak, 0);
  assert.equal(statsOf(log.slice(3, 4), '2026-12-15').streak, 0);
});

test('saved data is validated', () => {
  const ok = makeEntry('1', '2026-12-14', 600, true);
  assert.deepEqual(parseLog([ok, ok, { ...ok, id: '2', day: 'x' }, { ...ok, id: '3', seconds: 5 }, null, { ...ok, id: '4', seconds: 'x' }]).map((e) => e.id), ['1']);
  assert.deepEqual(parseLog('x'), []);
  assert.deepEqual(parseSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(parseSettings({ minutes: 500, prepSeconds: 7, intervalMinutes: 10, startBell: false, endBell: 'yes' }),
    { ...DEFAULT_SETTINGS, minutes: 180, prepSeconds: 10, intervalMinutes: 10, startBell: false });
});
