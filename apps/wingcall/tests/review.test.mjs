/** Findings of the first independent review, C1 to L7. Each of these failed before its fix. */
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { beforeEach, test } from 'node:test';
import { device, reset } from './support/device.mjs';
import { runChecks } from '../src/domain/checks.ts';
import { addDays, dayOf, momentOf } from '../src/domain/days.ts';
import { LINES } from '../src/domain/nudgeLines.ts';
import { NO_MEMORY } from '../src/domain/nudgeMemory.ts';
import { planNudges } from '../src/domain/nudges.ts';
import { report } from '../src/domain/report.ts';
import * as run from '../src/domain/run.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { DAY, HOUSE, act, ids, pause, recital } from './kit.mjs';

register('./support/loader.mjs', import.meta.url);
const store = await import('../src/state/store.ts');
const acts = await import('../src/state/act.ts');
const words = await import('../src/strings.ts');

const ZERO = momentOf(DAY, 900);
const s = (n) => ZERO + n * 1000;
const today = dayOf(new Date());
const one = (id = 'r1') => store.current().recitals.find((r) => r.id === id);
const show = (over) =>
  recital([act('a'), act('b'), act('c')], { date: addDays(today, 10), ...over });

beforeEach(() => {
  reset();
  store.forget();
  store.open();
});

test('C1: a new act is not timed until somebody times it', async () => {
  const { blankAct } = await import('../src/domain/programme.ts');
  const a = blankAct('n', recital([act('x', { setupId: 'cello' })]).items, HOUSE);
  assert.deepEqual([a.seconds, a.setupId], [null, 'cello']);
});

test('H2: a copy is made from what is on the page', () => {
  acts.putRecital(show());
  const id = acts.copyRecital({ ...one(), name: 'Spring', date: '2028-04-02' });
  assert.deepEqual(
    [one(id).name, one(id).date, one().name],
    ['Spring', '2028-04-02', 'Winter recital'],
  );
});

test('H3: undo in a run takes back the last tap, whatever it was', () => {
  acts.putRecital(show({ date: today }));
  acts.tapRun('r1', 'later');
  assert.equal(ids(one().items), 'b a c');
  assert.equal(acts.canUndoTap('r1'), true);
  acts.tapRun('r1', 'undo');
  assert.equal(ids(one().items), 'a b c');
  acts.tapRun('r1', 'start');
  acts.tapRun('r1', 'finish');
  const timed = one().run.marks;
  acts.tapRun('r1', 'later');
  acts.tapRun('r1', 'undo');
  assert.equal(ids(one().items), 'a b c');
  assert.deepEqual(one().run.marks, timed, 'the time of act a is still there');
  acts.tapRun('r1', 'undo');
  assert.equal(one().run.marks[0].to, null);
});

test('H3: moving an act later before the run can be undone on the programme too', () => {
  acts.putRecital(show());
  acts.changeItems('r1', (i) => i.slice(0, 2));
  acts.tapRun('r1', 'later');
  acts.undoItems('r1');
  assert.equal(ids(one().items), 'a b');
  acts.undoItems('r1');
  assert.equal(ids(one().items), 'a b c');
});

test('H4: a run that begins with a skip is not a forgotten one', () => {
  const r = run.skip(recital([act('a'), act('b')]), HOUSE, s(0));
  assert.equal(run.isStale(r, s(1)), false);
  assert.equal(run.isStale(r, s(9 * 3600)), true);
});

test('H6: a setup that is deleted takes the steps that need it with it, and no others', () => {
  acts.putRecital(show());
  acts.changeItems('r1', (i) => i.map((x) => (x.id === 'a' ? { ...x, setupId: 'guitar' } : x)));
  acts.changeItems('r1', (i) => i.map((x) => ({ ...x, setupId: 'piano' })));
  assert.equal(
    acts.changeHouse((h) => ({
      ...h,
      setups: h.setups.filter((x) => x.id !== 'guitar'),
      pairs: h.pairs.filter((p) => p.a !== 'guitar' && p.b !== 'guitar'),
    })),
    true,
  );
  assert.equal(acts.undoItems('r1'), true);
  assert.equal(one().items[0].setupId, 'piano');
  assert.equal(device.alerts.length, 0);
  assert.equal(acts.undoItems('r1'), false);
});

test('M2: an interval is not playing time and does not take its time', () => {
  let r = recital([act('a'), pause('i'), act('b')]);
  const at = [
    [0, 180],
    [180, 1400],
    [1420, 1600],
  ];
  for (const [from, to] of at) r = run.finish(run.start(r, HOUSE, s(from)), s(to));
  const p = report(r);
  assert.deepEqual(p.playing, { planned: 360, actual: 360 });
  assert.deepEqual(p.resting, { planned: 900, actual: 1220 });
  assert.deepEqual(p.longest, []);
});

test('M5: too many recitals is said in those words', () => {
  for (let i = 0; i < 60; i += 1) acts.putRecital(show({ id: `n${i}` }));
  assert.equal(acts.putRecital(show({ id: 'more' })), false);
  assert.match(device.alerts.at(-1).join(' '), /60 recitals/);
});

test('M6: a book that cannot be opened can be put aside, so that a backup can be restored', () => {
  acts.putRecital(show());
  device.broken = true;
  store.forget();
  store.open();
  assert.equal(store.current().trouble, 'storage');
  assert.equal(store.startOver(), true);
  assert.deepEqual([store.current().phase, store.current().recitals], ['ready', []]);
  assert.ok(
    [...device.files.keys()].some((n) => /^wingcall-damaged-/.test(n)),
    'the old file is kept',
  );
});

test('M10: the reasons stay true when keeping people apart costs a stage change', () => {
  const { reasons } = words.suggestionWords({
    saved: -30,
    moved: 2,
    pinned: 0,
    before: { clashes: 1, changes: 1, seconds: 0 },
    after: { clashes: 0, changes: 2, seconds: 0 },
  });
  assert.ok(reasons.some((r) => /2 stage changes instead of 1/.test(r)));
  assert.ok(!reasons.some((r) => /stand together/.test(r)));
});

test('M11: no line claims a guess of three minutes or an interval that may not be there', () => {
  const all = [...LINES.lengths, ...LINES.over].map((l) => l.title + l.body).join('\n');
  assert.doesNotMatch(all, /Three minutes|The interval is/);
  const house = { ...HOUSE, rules: { ...HOUSE.rules, guess: 300 } };
  const r = recital([act('a', { seconds: null })], { date: addDays(DAY, 9) });
  const said = LINES.lengths.map((_, line) => {
    const shown = [
      { kind: 'lengths', recitalId: 'q', line, day: addDays(DAY, -9), at: 1, fate: 'answered' },
    ];
    const memory = { ...NO_MEMORY, answer: 'yes', lastVisit: DAY, shown };
    return planNudges({
      book: { recitals: [r], house },
      now: ZERO,
      memory,
      settings: DEFAULT_SETTINGS,
    })[0].body;
  });
  assert.ok(said.some((b) => /5:00/.test(b)));
});

test('L2: the nudge and the report round alike', () => {
  const late = (seconds) => {
    let r = recital([act('a')]);
    r = run.finish(run.start(r, HOUSE, s(0)), s(180 + seconds));
    const memory = { ...NO_MEMORY, answer: 'yes', lastVisit: DAY };
    const [n] = planNudges({
      book: { recitals: [r], house: HOUSE },
      now: s(4000),
      memory,
      settings: DEFAULT_SETTINGS,
    });
    return [
      /on time/.test(n.title + n.body),
      /on time/.test(words.endedWords(report(r).endedLate, true)),
    ];
  };
  for (const [t, onTime] of [
    [20, true],
    [45, false],
    [-45, false],
  ])
    assert.deepEqual(late(t), [onTime, onTime], `${t} s`);
});

test('L3, L4: nothing played, and a last act that nobody ended', () => {
  let r = recital([act('a')]);
  assert.equal(report(run.skip(r, HOUSE, s(0))).endedLate, null);
  r = run.start(r, HOUSE, s(0));
  const closed = run.close(r, s(9 * 3600));
  assert.equal(report(closed).endedLate, null);
  assert.doesNotMatch(words.endedWords(null, true), /before the last/);
  assert.deepEqual(run.undo(closed).run, r.run, 'open again, its start still there');
});

test('L5: an interval only counts between acts', () => {
  const long = Array.from({ length: 13 }, (_, i) => act(`a${i}`, { seconds: 300 }));
  const kinds = (items) => runChecks(recital(items), HOUSE).map((c) => c.kind);
  assert.deepEqual(kinds([pause('i'), ...long]), ['interval']);
  assert.deepEqual(kinds([...long, pause('i')]), ['interval']);
  assert.deepEqual(kinds([long[0], pause('i'), ...long.slice(1)]), []);
});

test('L7: changing the clock after settings were lost does not turn nudges on', () => {
  device.db.exec("INSERT OR REPLACE INTO desk (name, body) VALUES ('settings', '{}')");
  store.forget();
  store.open();
  acts.changeSettings({ clock: '24' });
  assert.deepEqual(store.current().settings.nudges, { lengths: false, over: false, after: false });
});
