import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { at, finishedSession, ids, labels, loggedSession, tiedSession, TODAY } from './fixtures.mjs';

const fresh = () => d.newSession({ id: 'sx', number: 9, clientCode: 'XY-01', date: TODAY, now: at('07:00:00') });

test('a session timed across two codes and a pause adds up by whole minutes', () => {
  const s = finishedSession();
  assert.equal(s.status, 'finished');
  assert.deepEqual(s.segments.map((x) => [x.code, x.minutes]), [['97110', 23], ['97530', 11], ['97110', 10]]);
  const u = d.sessionUnits(s, 0);
  assert.equal(u.timedMinutes, 44);
  assert.equal(u.timedUnits, 3);
  assert.deepEqual(u.lines.map((l) => [l.code, l.minutes, l.units]), [['97110', 33, 2], ['97530', 11, 1]]);
});

test('a new session is paused and empty, and the first timed tap starts it', () => {
  const s = fresh();
  assert.equal(s.status, 'paused');
  assert.equal(s.segments.length, 0);
  const running = d.startSegment(s, labels[0], { now: at('07:01:00'), id: ids() });
  assert.equal(running.status, 'running');
  assert.equal(d.activeSegment(running)?.code, '97110');
});

test('tapping the running label again changes nothing', () => {
  const running = d.startSegment(fresh(), labels[0], { now: at('07:01:00'), id: ids() });
  assert.equal(d.startSegment(running, labels[0], { now: at('07:02:00'), id: ids() }), running);
});

test('switching labels stops the running segment with floor minutes', () => {
  const a = d.startSegment(fresh(), labels[0], { now: at('07:00:00'), id: ids() });
  const b = d.startSegment(a, labels[1], { now: at('07:09:59'), id: ids() });
  assert.equal(b.segments[0].minutes, 9);
  assert.equal(b.segments[0].stoppedAt, at('07:09:59'));
  assert.equal(d.activeSegment(b)?.code, '97530');
});

test('an untimed label is added once and does not touch the clock', () => {
  const a = d.startSegment(fresh(), labels[0], { now: at('07:00:00'), id: ids() });
  const b = d.startSegment(a, labels[2], { now: at('07:05:00'), id: ids() });
  assert.equal(b.status, 'running');
  assert.equal(d.activeSegment(b)?.code, '97110');
  assert.equal(b.segments[0].timed, false);
  assert.equal(b.segments[1].code, '97110');
  assert.equal(d.startSegment(b, labels[2], { now: at('07:06:00'), id: ids() }), b);
});

test('an untimed label alone leaves the session paused', () => {
  const s = d.startSegment(fresh(), labels[2], { now: at('07:05:00'), id: ids() });
  assert.equal(s.status, 'paused');
  assert.equal(d.sessionUnits(s, 0).untimedUnits, 1);
});

test('live minutes of a running segment are floor(elapsed seconds / 60)', () => {
  const s = d.startSegment(fresh(), labels[0], { now: at('07:00:00'), id: ids() });
  const seg = d.activeSegment(s);
  const start = Date.parse(at('07:00:00'));
  assert.equal(d.segmentMinutes(seg, start + 59_000), 0);
  assert.equal(d.segmentMinutes(seg, start + 60_000), 1);
  assert.equal(d.segmentMinutes(seg, start + 125_999), 2);
  assert.equal(d.segmentSeconds(seg, start + 125_999), 125);
  assert.equal(d.sessionUnits(s, start + 8 * 60_000).totalUnits, 1);
  assert.equal(d.sessionUnits(s, start + 7 * 60_000).totalUnits, 0);
});

test('the state machine allows only the documented moves', () => {
  const running = d.startSegment(fresh(), labels[0], { now: at('07:00:00'), id: ids() });
  const paused = d.pauseSession(running, at('07:10:00'));
  assert.equal(paused.status, 'paused');
  assert.throws(() => d.pauseSession(paused, at('07:11:00')), RangeError);
  assert.throws(() => d.logSession(running), RangeError);
  assert.throws(() => d.logSession(paused), RangeError);
  const finished = d.finishSession(paused, at('07:12:00'));
  assert.throws(() => d.finishSession(finished, at('07:13:00')), RangeError);
  assert.throws(() => d.pauseSession(finished, at('07:13:00')), RangeError);
  assert.throws(() => d.startSegment(finished, labels[0], { now: at('07:14:00'), id: ids() }), RangeError);
  const logged = d.logSession(finished);
  assert.equal(logged.status, 'logged');
  for (const to of ['running', 'paused', 'finished', 'logged']) assert.throws(() => d.assertSessionTransition('logged', to), RangeError);
});

test('finishing an empty session is refused', () => {
  assert.throws(() => d.finishSession(fresh(), at('07:30:00')), /Nothing was timed/);
});

test('a logged session is read-only', () => {
  const logged = loggedSession();
  assert.throws(() => d.setSegmentMinutes(logged, logged.segments[0].id, 5), RangeError);
  assert.throws(() => d.startSegment(logged, labels[0], { now: at('13:00:00'), id: ids() }), RangeError);
  assert.throws(() => d.setTiePicks(logged, ['A']), RangeError);
  assert.throws(() => d.assertDiscardable(logged), /read-only/);
  assert.doesNotThrow(() => d.assertDiscardable(finishedSession()));
});

test('a segment left running over 12 hours is flagged and not counted until its minutes are edited', () => {
  let s = d.startSegment(fresh(), labels[0], { now: at('00:00:00'), id: ids() });
  assert.equal(d.isStale(s, Date.parse(at('11:59:00'))), false);
  assert.equal(d.isStale(s, Date.parse(at('12:01:00'))), true);
  s = d.finishSession(s, '2026-12-06T01:00:00.000Z');
  assert.equal(s.segments[0].overrun, true);
  assert.equal(s.segments[0].minutes, 0);
  assert.match(d.logBlockers(s)[0], /12 hours/);
  assert.throws(() => d.logSession(s), /12 hours/);
  const edited = d.setSegmentMinutes(s, s.segments[0].id, 40);
  assert.equal(edited.segments[0].overrun, false);
  assert.equal(d.logSession(edited).status, 'logged');
});

test('segment minutes can be edited only on a finished session, for timed segments, within 0 to 1440', () => {
  const s = finishedSession();
  const id = s.segments[0].id;
  assert.equal(d.setSegmentMinutes(s, id, 30).segments[0].minutes, 30);
  assert.equal(d.setSegmentMinutes(s, id, 0).segments[0].minutes, 0);
  assert.throws(() => d.setSegmentMinutes(s, id, 1441), RangeError);
  assert.throws(() => d.setSegmentMinutes(s, id, -1), RangeError);
  assert.throws(() => d.setSegmentMinutes(s, id, 2.5), RangeError);
  assert.throws(() => d.setSegmentMinutes(s, 'nope', 5), /not in this session/);
  const running = d.startSegment(fresh(), labels[0], { now: at('07:00:00'), id: ids() });
  assert.throws(() => d.setSegmentMinutes(running, running.segments[0].id, 5), RangeError);
  let u = d.startSegment(fresh(), labels[2], { now: at('07:00:00'), id: ids() });
  u = d.startSegment(u, labels[0], { now: at('07:01:00'), id: ids() });
  u = d.finishSession(u, at('07:20:00'));
  assert.throws(() => d.setSegmentMinutes(u, u.segments[0].id, 3), /untimed/);
});

test('a tie must be resolved before logging, picks are validated, and editing minutes clears them', () => {
  const s = tiedSession();
  assert.equal(d.sessionUnits(s, 0).resolved, false);
  assert.match(d.logBlockers(s)[0], /tied unit/);
  assert.throws(() => d.logSession(s), RangeError);
  assert.throws(() => d.setTiePicks(s, ['A']), /Choose 2/);
  assert.throws(() => d.setTiePicks(s, ['A', 'A']), RangeError);
  assert.throws(() => d.setTiePicks(s, ['A', 'Z']), RangeError);
  const picked = d.setTiePicks(s, ['B', 'C']);
  assert.deepEqual(d.sessionUnits(picked, 0).lines.map((l) => l.units), [0, 1, 1]);
  assert.equal(d.logSession(picked).status, 'logged');
  const edited = d.setSegmentMinutes(picked, picked.segments[0].id, 11);
  assert.deepEqual(edited.tiePicks, []);
  assert.throws(() => d.setTiePicks(finishedSession(), ['97110']), /no tie/);
});

test('an amended copy keeps the original, needs a reason, and starts finished', () => {
  const logged = loggedSession();
  const copy = d.amendSession(logged, { id: 's9', number: 7, reason: ' Wrong code ', now: at('12:00:00'), newSegmentId: (i) => `n${i}` });
  assert.equal(copy.status, 'finished');
  assert.equal(copy.amendedFromId, 's1');
  assert.equal(copy.amendReason, 'Wrong code');
  assert.deepEqual(copy.segments.map((x) => x.id), ['n0', 'n1', 'n2']);
  assert.deepEqual(copy.segments.map((x) => x.minutes), logged.segments.map((x) => x.minutes));
  assert.equal(logged.status, 'logged');
  assert.equal(logged.amendedFromId, null);
  assert.throws(() => d.amendSession(logged, { id: 's9', number: 7, reason: '  ', now: at('12:00:00'), newSegmentId: (i) => `n${i}` }), /required/);
  assert.throws(() => d.amendSession(finishedSession(), { id: 's9', number: 7, reason: 'x', now: at('12:00:00'), newSegmentId: (i) => `n${i}` }), /logged/);
});

test('session numbers are never reused and restore never moves the counter back', () => {
  const first = d.takeSessionNumber({ nextSession: 1 });
  assert.equal(first.number, 1);
  const second = d.takeSessionNumber(first.counters);
  assert.equal(second.number, 2);
  assert.equal(d.formatSessionLabel(second.number), 'S-0002');
  assert.deepEqual(d.mergeCounters({ nextSession: 12 }, { nextSession: 5 }), { nextSession: 12 });
  assert.deepEqual(d.mergeCounters({ nextSession: 3 }, { nextSession: 40 }), { nextSession: 40 });
});

test('validation rejects two running segments, a stop before a start and bad client codes', () => {
  const s = d.startSegment(fresh(), labels[0], { now: at('07:00:00'), id: ids() });
  const open = s.segments[0];
  assert.throws(() => d.makeSession({ ...s, segments: [open, { ...open, id: 'other' }] }), /latest segment/);
  assert.throws(() => d.makeSession({ ...s, status: 'paused' }), /still running/);
  assert.throws(() => d.makeSession({ ...s, segments: [{ ...open, stoppedAt: at('06:00:00') }], status: 'paused' }), /before it starts/);
  assert.throws(() => d.makeSession({ ...s, clientCode: '' }), /required/);
  assert.throws(() => d.makeSession({ ...s, clientCode: 'x'.repeat(17) }), /too long/);
  assert.throws(() => d.makeSession({ ...s, clientCode: 'A\nB' }), RangeError);
  assert.throws(() => d.makeSession({ ...s, date: '2026-02-30' }), RangeError);
  assert.throws(() => d.makeSession({ ...s, amendReason: 'x' }), /amended copy/);
  assert.equal(d.cleanClientCode('  JD-04 '), 'JD-04');
});

test('forms parse whole minutes strictly', () => {
  assert.equal(d.parseMinutes(' 45 '), 45);
  assert.equal(d.parseMinutes('0'), 0);
  assert.equal(d.parseMinutes('1440'), 1440);
  for (const bad of ['', '1.5', '-3', '1441', 'abc', '12345']) assert.throws(() => d.parseMinutes(bad), RangeError, bad);
});

test('labels need a single-line code and the settings currency is three letters', () => {
  assert.deepEqual(d.makeLabel({ id: 'a1', code: ' 97110 ', timed: true }), { id: 'a1', code: '97110', timed: true });
  assert.throws(() => d.makeLabel({ id: 'a1', code: '', timed: true }), /required/);
  assert.throws(() => d.makeLabel({ id: 'a1', code: 'x'.repeat(25), timed: true }), /too long/);
  assert.throws(() => d.makeLabel({ id: 'a1', code: 'A\nB', timed: true }), RangeError);
  assert.equal(d.makeSettings({ currency: 'eur', setupDone: true }).currency, 'EUR');
  assert.throws(() => d.makeSettings({ currency: 'EURO', setupDone: true }), RangeError);
});

test('an empty choice clears a tie pick, and a pick can be changed before logging', () => {
  const s = tiedSession();
  const picked = d.setTiePicks(s, ['A', 'B']);
  assert.deepEqual(picked.tiePicks, ['A', 'B']);
  assert.deepEqual(d.setTiePicks(picked, ['B', 'C']).tiePicks, ['B', 'C']);
  const cleared = d.setTiePicks(picked, []);
  assert.deepEqual(cleared.tiePicks, []);
  assert.equal(d.sessionUnits(cleared, 0).resolved, false);
});

test('the dial seconds for a stopped segment are its confirmed minutes', () => {
  const s = finishedSession();
  const edited = d.setSegmentMinutes(s, s.segments[0].id, 30);
  assert.equal(d.segmentSeconds(edited.segments[0], 0), 1800);
  assert.equal(d.segmentSeconds({ ...edited.segments[0], timed: false, minutes: 0 }, 0), 0);
});

test('a clock that moved backwards still pauses, finishes and switches', () => {
  const run = () => d.startSegment(fresh(), labels[0], { now: at('07:10:00'), id: ids() });
  const paused = d.pauseSession(run(), at('07:05:00'));
  assert.equal(paused.segments[0].stoppedAt, at('07:10:00'));
  assert.equal(paused.segments[0].minutes, 0);
  assert.equal(d.finishSession(run(), at('07:00:00')).status, 'finished');
  const switched = d.startSegment(run(), labels[1], { now: at('07:01:00'), id: ids() });
  assert.equal(switched.segments[0].minutes, 0);
  assert.equal(d.activeSegment(switched)?.code, '97530');
});
