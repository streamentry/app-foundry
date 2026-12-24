import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_NUDGES, EMPTY_LOG, KINDS, LINES, onReminderTap, planNudge, settleNudges } from '../src/domain/nudges.ts';
import { startPlan } from '../src/domain/truck.ts';
import { item, market, night, serve, truckOf } from './kit.mjs';

const at = (s) => new Date(s).getTime();
const DAY = 86_400_000;
const all = { ...DEFAULT_NUDGES, close: true, plan: true, short: true };
const ask = (truck, now, over = {}) => planNudge({ truck, prefs: all, now: at(now), lastOpenAt: at(now), history: [], ignored: 0, h24: true, ...over });
const plan = (t, date, p = market) => startPlan(t, { id: 'p', date, pitchId: p.id, expected: 100, start: p.start, end: p.end }, 0);
const base = truckOf(item('a', { name: 'Brisket' }));

test('off by default, and quiet without a reason', () => {
  assert.equal(ask(plan(base, '2026-06-03'), '2026-06-03T10:00', { prefs: DEFAULT_NUDGES }), null);
  assert.equal(ask(base, '2026-06-03T10:00'), null);
});
test('an open day is asked about an hour after it ends', () => {
  const n = ask(plan(base, '2026-06-03'), '2026-06-03T10:00');
  assert.deepEqual([n.kind, n.at, n.about], ['close', at('2026-06-03T16:00'), 'p']);
  assert.match(n.title, /Canal Market/);
});
test('a late service is asked about the next morning', () => {
  assert.equal(ask(plan(base, '2026-06-03', night), '2026-06-03T18:00').at, at('2026-06-04T09:00'));
  assert.equal(ask(plan(base, '2026-06-03', { ...market, end: 1290 }), '2026-06-03T18:00').at, at('2026-06-04T09:00'));
});
test('a weekday served twice in four weeks is a habit', () => {
  let t = serve(base, '2026-05-23', { actual: 150 });
  assert.equal(ask(t, '2026-06-03T10:00'), null);
  t = serve(t, '2026-05-30', { actual: 180 });
  const n = ask(t, '2026-06-03T10:00');
  assert.deepEqual([n.kind, n.about, n.at], ['plan', '2026-06-06', at('2026-06-05T17:00')]);
  assert.match(`${n.title} ${n.body}`, /Saturday is usually Canal Market.*180/);
  assert.notEqual(ask(plan(t, '2026-06-06'), '2026-06-03T10:00').kind, 'plan', 'planned already');
});
test('two sell-outs in a row are worth a line, one is not', () => {
  let t = serve(base, '2026-06-01', { outs: { a: { soldAt: 780 } } });
  assert.equal(ask(t, '2026-06-02T10:00'), null);
  t = serve(t, '2026-06-02', { outs: { a: { soldAt: 790 } } });
  const n = ask(t, '2026-06-02T20:00');
  assert.deepEqual([n.kind, n.about, n.at], ['short', 'a', at('2026-06-03T17:00')]);
  assert.match(n.body, /13:10/);
  t = serve(t, '2026-06-03', { outs: { a: { left: 1000 } } });
  assert.equal(ask(t, '2026-06-03T20:00'), null);
});
test('at most one every two days, never the same one again within two weeks', () => {
  const t = plan(base, '2026-06-03');
  const sent = (kind, when, about) => ({ kind, line: 0, at: at(when), about });
  assert.equal(ask(t, '2026-06-03T10:00', { history: [sent('short', '2026-06-02T17:00', 'x')] }), null);
  assert.equal(ask(t, '2026-06-03T10:00', { history: [sent('plan', '2026-06-02T17:00', 'x')] })?.kind, 'close', 'counting belongs to the day the plan reminder was about');
  assert.equal(ask(t, '2026-06-03T10:00', { history: [sent('plan', '2026-06-01T17:00', 'x')] })?.kind, 'close');
  assert.equal(ask(t, '2026-06-03T10:00', { history: [sent('close', '2026-05-31T17:00', 'p')] }), null);
});
test('opening the app every day does not push a reminder away', () => {
  let t = serve(base, '2026-05-23');
  t = serve(t, '2026-05-30');
  const times = ['2026-06-01T08:00', '2026-06-03T12:00', '2026-06-05T16:59'].map((now) => ask(t, now).at);
  assert.equal(new Set(times).size, 1);
});
test('stops after three ignored or three silent weeks', () => {
  const t = plan(base, '2026-06-03');
  assert.equal(ask(t, '2026-06-03T10:00', { ignored: 3 }), null);
  assert.equal(ask(t, '2026-06-03T10:00', { lastOpenAt: at('2026-05-01T10:00') }), null);
});
test('settling: sent, ignored, held, and a fresh start after a pause', () => {
  const planned = { kind: 'plan', line: 2, at: 1000, about: 'd', title: 't', body: 'b' };
  assert.equal(settleNudges({ ...EMPTY_LOG, planned }, 500).history.length, 0);
  assert.deepEqual([settleNudges({ ...EMPTY_LOG, planned }, 2000).history.length, settleNudges({ ...EMPTY_LOG, planned, ignored: 1 }, 2000).ignored], [1, 0]);
  assert.equal(settleNudges({ ...EMPTY_LOG, planned }, 1000 + 2 * DAY).ignored, 1);
  assert.equal(settleNudges({ ...EMPTY_LOG, planned }, 2000, true).history.length, 0);
  assert.equal(settleNudges({ planned: null, history: [{ kind: 'plan', line: 0, at: 0, about: '' }], ignored: 3 }, 15 * DAY).ignored, 0);
});
test('every kind has six different lines, used in turn, with nothing left unfilled', () => {
  for (const k of KINDS) { assert.ok(LINES[k].length >= 6); assert.equal(new Set(LINES[k].map((l) => l.title)).size, LINES[k].length); for (const l of LINES[k]) assert.doesNotMatch(l.title + l.body, /!/); }
  const t = plan(base, '2026-06-20');
  const seen = LINES.close.map((_, i) => ask(t, '2026-06-20T10:00', { history: [{ kind: 'close', line: i, at: at('2026-06-01T10:00'), about: 'old' }] }));
  assert.equal(new Set(seen.map((n) => n.line)).size, LINES.close.length);
  for (const n of seen) assert.doesNotMatch(n.title + n.body, /[{}]/);
});
test('a long name leaves room in the title and is whole in the text', () => {
  const name = 'Twelve hour smoked brisket with burnt ends';
  let t = truckOf(item('a', { name }));
  t = serve(serve(t, '2026-06-01', { outs: { a: { soldAt: 780 } } }), '2026-06-02', { outs: { a: { soldAt: 780 } } });
  assert.match(ask(t, '2026-06-02T20:00').title, /^Twelve hour smoked… ran out/);
});
test('a tap over unsaved input asks first', () => {
  assert.equal(onReminderTap('/close'), 'ask');
  assert.equal(onReminderTap('/'), 'open');
});

test('a daily trader who keeps selling out is told once, not never', () => {
  let t = base;
  const history = [];
  let planned = null;
  for (let d = 1; d <= 13; d++) {
    const date = `2026-06-${String(d).padStart(2, '0')}`;
    t = serve(t, date, { outs: { a: { soldAt: 780 } } });
    const now = at(`${date}T18:00`);
    if (planned && planned.at <= now) history.push(planned);
    planned = planNudge({ truck: t, prefs: { ...DEFAULT_NUDGES, short: true }, now, lastOpenAt: now, history, ignored: 0, h24: true });
  }
  assert.equal(history.length, 1);
});
test('a plan nobody closed does not silence the next weeks', () => {
  let t = serve(serve(base, '2026-05-23'), '2026-05-30');
  t = plan(t, '2026-06-06');
  const history = [{ kind: 'close', line: 0, at: at('2026-06-06T16:00'), about: 'p' }];
  const n = ask(t, '2026-06-09T10:00', { history });
  assert.deepEqual([n.kind, n.about], ['plan', '2026-06-13']);
});

test('turning on "ran out" in the middle of a run still brings one', () => {
  let t = base;
  for (let d = 1; d <= 10; d++) t = serve(t, `2026-06-${String(d).padStart(2, '0')}`, { outs: { a: { soldAt: 780 } } });
  assert.equal(ask(t, '2026-06-10T18:00').at, at('2026-06-11T17:00'));
  const history = [{ kind: 'plan', line: 0, at: at('2026-06-10T17:00'), about: 'x' }];
  assert.equal(ask(t, '2026-06-10T18:00', { history }).at, at('2026-06-12T17:00'), 'after the gap, not dropped');
});
test('never two on one day, even for the day a plan reminder was about', () => {
  const t = plan(base, '2026-06-03', { ...market, start: 1080, end: 1200 });
  const history = [{ kind: 'plan', line: 0, at: at('2026-06-03T17:00'), about: 'x' }];
  assert.equal(ask(t, '2026-06-03T17:30', { history }).at, at('2026-06-04T09:00'));
});
