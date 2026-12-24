import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { at, head, lawn, part, TODAY } from './support/lawn.mjs';
import {
  addHead,
  addStation,
  addView,
  EMPTY_YARD,
  mark,
  removeView,
  savePart,
  unmark,
  walked,
} from '../src/yard/change.ts';
import { dayOf, daysBetween, momentOf } from '../src/yard/day.ts';
import { setSeasonDate, tick, TASKS } from '../src/yard/season.ts';
import { fill, LINES } from '../src/nudge/lines.ts';
import { arrive, EMPTY_MEMORY, readMemory, touchSettings } from '../src/nudge/memory.ts';
import { GAP_DAYS, planNudges, SILENCE_DAYS } from '../src/nudge/plan.ts';
import { DEFAULT_SETTINGS } from '../src/settings.ts';

const NOW = momentOf(TODAY, 15);
const DAY = 86_400_000;
const yes = { ...EMPTY_MEMORY, answer: 'yes' };
const leak = (since = '2027-04-01') => ({ what: 'leaking', since, note: '' });
const broken = () => mark(lawn(), 'h1', leak());
const plan = (yard, over = {}) =>
  planNudges({ yard, now: NOW, settings: DEFAULT_SETTINGS, memory: yes, ...over });
const kinds = (p) => p.map((n) => n.kind);
const only = (kind) => ({
  ...DEFAULT_SETTINGS,
  nudges: { trouble: false, season: false, unwalked: false, bare: false, [kind]: true },
});
/** Everything done: walked, flagged, no problem, no date. */
const quiet = () => {
  let y = lawn();
  for (const s of ['s1', 's2', 's3']) y = walked(y, s, TODAY);
  return y;
};

test('nothing is planned without a yes, and nothing about a yard in order', () => {
  assert.ok(plan(broken()).length > 0);
  for (const answer of [null, 'no'])
    assert.deepEqual(plan(broken(), { memory: { ...yes, answer } }), []);
  assert.deepEqual(plan(quiet()), []);
  assert.deepEqual(plan(EMPTY_YARD), []);
});

test('each kind comes from something that is true of the yard, and goes when it is not', () => {
  assert.ok(kinds(plan(broken(), { settings: only('trouble') })).every((k) => k === 'trouble'));
  assert.deepEqual(plan(unmark(broken(), 'h1'), { settings: only('trouble') }), []);

  assert.ok(plan(lawn(), { settings: only('unwalked') }).length > 0);
  let y = lawn();
  for (const s of ['s1', 's2', 's3']) y = walked(y, s, TODAY);
  assert.deepEqual(plan(y, { settings: only('unwalked') }), []);

  y = addView(quiet(), { id: 'side', name: 'Side strip', picture: null, addedOn: '2027-04-01' });
  const bare = plan(y);
  assert.ok(bare.length > 0 && bare.every((n) => n.kind === 'bare'));
  assert.match(JSON.stringify(bare), /Side strip/);
  assert.deepEqual(plan(addHead(y, head('n', 's1', at('side', 1, 1)))), []);
  assert.deepEqual(plan(savePart(y, part('n', { at: at('side', 1, 1) }))), []);
  assert.deepEqual(plan(removeView(y, 'side')), []);

  y = setSeasonDate(quiet(), 'winterize', '2027-10-20');
  const [only1, ...rest] = plan(y);
  assert.equal(rest.length, 0);
  assert.equal(only1.at, momentOf('2027-10-20', DEFAULT_SETTINGS.hour));
  for (const t of TASKS.winterize) y = tick(y, 'winterize', t.id);
  assert.deepEqual(plan(y), []);
});

test('a switch in Settings silences its kind', () => {
  const y = setSeasonDate(broken(), 'startup', '2027-04-20');
  for (const kind of ['trouble', 'season', 'unwalked', 'bare']) {
    const settings = {
      ...DEFAULT_SETTINGS,
      nudges: { ...DEFAULT_SETTINGS.nudges, [kind]: false },
    };
    assert.ok(!kinds(plan(y, { settings })).includes(kind));
  }
});

test('at most one a day, days apart, wider each time, and an end after three weeks', () => {
  const p = plan(broken());
  const days = p.map((n) => daysBetween(TODAY, dayOf(n.at)));
  assert.equal(days[0], GAP_DAYS);
  for (let i = 1; i < days.length; i += 1) assert.equal(days[i] - days[i - 1], GAP_DAYS * 2 ** i);
  assert.ok(days.at(-1) <= SILENCE_DAYS);
  assert.ok(p.length >= 2 && p.length <= 4);
});

test('a date of the owner takes the day, and nothing else comes on it', () => {
  const y = setSeasonDate(broken(), 'startup', '2027-04-13');
  const p = plan(y);
  assert.equal(new Set(p.map((n) => dayOf(n.at))).size, p.length);
  assert.equal(p.find((n) => dayOf(n.at) === '2027-04-13').kind, 'season');
  const both = setSeasonDate(y, 'midseason', '2027-04-13');
  assert.equal(plan(both).filter((n) => dayOf(n.at) === '2027-04-13').length, 1);
  assert.ok(
    !kinds(plan(setSeasonDate(quiet(), 'startup', '2027-04-09'))).includes('season'),
    'past',
  );
});

test('nudges keep to the chosen hour and never fall into the night', () => {
  for (const hour of [8, 12, 20]) {
    for (const n of plan(broken(), { settings: { ...DEFAULT_SETTINGS, hour } }))
      assert.equal(new Date(n.at).getHours(), hour);
  }
  for (const hour of [0, 3, 23, 99]) {
    for (const n of plan(broken(), { settings: { ...DEFAULT_SETTINGS, hour } })) {
      const h = new Date(n.at).getHours();
      assert.ok(h >= 8 && h <= 20, `${h}`);
    }
  }
});

test('ignored nudges come more rarely, then not at all, until Settings are touched', () => {
  const firstDay = (streak) => {
    const p = plan(broken(), { memory: { ...yes, streak, shownAt: NOW - DAY } });
    return p.length === 0 ? null : daysBetween(dayOf(NOW - DAY), dayOf(p[0].at));
  };
  assert.equal(firstDay(0), 4, 'never sooner than three days after the last visit');
  assert.equal(firstDay(1), 6);
  assert.equal(firstDay(2), 12);
  assert.equal(firstDay(4), null);
  assert.equal(firstDay(touchSettings({ ...yes, streak: 4 }).streak), 4);
});

test('opening the app soon after a nudge counts as an answer; opening it days later does not', () => {
  const planned = [
    { kind: 'trouble', line: 2, at: NOW - 5 * DAY },
    { kind: 'unwalked', line: 0, at: NOW - 3_600_000 },
    { kind: 'trouble', line: 3, at: NOW + 5 * DAY },
  ];
  const quick = arrive({ ...yes, planned, streak: 1 }, NOW);
  assert.equal(quick.streak, 0);
  assert.equal(quick.shownAt, NOW - 3_600_000);
  assert.deepEqual(quick.lines, { trouble: 2, unwalked: 0 });
  assert.deepEqual(quick.planned, []);
  const late = arrive({ ...yes, planned: planned.slice(0, 1), streak: 1 }, NOW);
  assert.equal(late.streak, 2);
  assert.equal(arrive(yes, NOW).streak, 0, 'no nudge, nothing to answer');
});

test('the same line never comes twice in a row, within a plan or between plans', () => {
  const settings = only('trouble');
  let memory = yes;
  let now = NOW;
  let last = null;
  for (let round = 0; round < 20; round += 1) {
    const p = plan(broken(), { settings, memory, now });
    assert.ok(p.length > 0);
    for (const n of p) {
      assert.notEqual(n.line, last);
      last = n.line;
    }
    now = p.at(-1).at + 3_600_000;
    memory = arrive(
      { ...memory, planned: p.map(({ kind, line, at: t }) => ({ kind, line, at: t })) },
      now,
    );
    assert.equal(memory.streak, 0);
  }
});

test('a clock that was set back does not lock nudges out or let them pile up', () => {
  const p = plan(broken(), { memory: { ...yes, shownAt: NOW + 400 * DAY } });
  assert.ok(p.length > 0);
  assert.ok(daysBetween(TODAY, dayOf(p[0].at)) >= GAP_DAYS);
});

test('a fresh mark is left alone for three days, and the age is that of the day it fires', () => {
  const y = mark(quiet(), 'h1', leak(TODAY));
  const p = plan(y);
  assert.equal(daysBetween(TODAY, dayOf(p[0].at)), 3);
  const aged = LINES.trouble.findIndex(([t, b]) => /\{ago\}/i.test(t + b));
  const first = plan(y, { memory: { ...yes, lines: { trouble: aged - 1 } } })[0];
  assert.match(`${first.title} ${first.body}`, /3 days ago/i);
});

test('a buried part can be the subject too, named, also without a picture', () => {
  let y = savePart(quiet(), part('p7', { part: 'shutoff' }));
  y = mark(y, 'p7', { what: 'stuck', since: '2027-04-01', note: '' });
  for (let line = 0; line < LINES.trouble.length; line += 1) {
    const [n] = plan(y, { memory: { ...yes, lines: { trouble: line - 1 } } });
    assert.match(`${n.title} ${n.body}`, /main shut-off/i);
    assert.doesNotMatch(`${n.title} ${n.body}`, /[{}]|undefined|, ?\.|\. \.| {2}/);
  }
});

test('every pool has six lines or more, all different, and every gap is filled', () => {
  const values = {
    trouble: {
      thing: 'the rotor at station 3',
      trouble: 'leaking',
      ago: '4 days ago',
      place: 'Front yard',
    },
    season: { task: 'Winterizing', left: '1 thing' },
    unwalked: { no: '5', count: '1 station' },
    bare: { view: 'Side strip', sheet: 'picture', ago: '9 days ago' },
  };
  for (const [kind, lines] of Object.entries(LINES)) {
    assert.ok(lines.length >= 6, kind);
    assert.equal(new Set(lines.map((l) => l.join('|'))).size, lines.length);
    for (const line of lines) {
      const text = fill(line, values[kind]);
      const all = `${text.title} / ${text.body}`;
      assert.doesNotMatch(all, /[{}]|undefined/, all);
      assert.doesNotMatch(all, /!|miss you|streak|hurry|don't forget|ready for|boost/i, all);
      assert.doesNotMatch(all, /\p{Extended_Pictographic}/u, all);
      assert.match(text.title, /^[\p{Lu}\d]/u, all);
      assert.ok(text.title.length <= 50 && text.body.length <= 120, all);
    }
  }
});

test('DESIGN.md shows the lines that ship', () => {
  const doc = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8').replace(/\s+/g, ' ');
  for (const lines of Object.values(LINES))
    for (const [title, body] of lines) assert.ok(doc.includes(`"${title}" / "${body}"`), title);
});

test('damaged memory is dropped without a burst of nudges', () => {
  assert.deepEqual(readMemory(null, NOW), EMPTY_MEMORY);
  for (const bad of ['', '{', '[]', '{"streak":-1}', JSON.stringify({ ...yes, answer: 'maybe' })]) {
    const m = readMemory(bad, NOW);
    assert.equal(m.answer, null);
    assert.equal(m.shownAt, NOW);
  }
  const kept = {
    ...yes,
    shownAt: 5,
    streak: 2,
    lines: { bare: 1 },
    planned: [{ kind: 'bare', line: 1, at: 9 }],
  };
  assert.deepEqual(readMemory(JSON.stringify(kept), NOW), kept);
});

test('a new station gets two days before anyone asks about it', () => {
  const y = addStation(quiet(), { id: 's8', no: 8, addedOn: TODAY });
  assert.ok(plan(y).every((n) => daysBetween(TODAY, dayOf(n.at)) >= 2));
});
