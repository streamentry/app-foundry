import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, dayOf, daysBetween, momentOf } from '../src/domain/days.ts';
import { LINES } from '../src/domain/nudgeLines.ts';
import { NO_MEMORY, queued, readMemory, usualHour, visit } from '../src/domain/nudgeMemory.ts';
import { NUDGE_KINDS, RULES, planNudges } from '../src/domain/nudges.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { HOUSE, act, recital } from './kit.mjs';

const TODAY = '2027-05-01';
const NOON = momentOf(TODAY, 12 * 60);
const YES = { ...NO_MEMORY, answer: 'yes', lastVisit: TODAY };
const unknown = (over) =>
  recital([act('a'), act('b', { seconds: null }), act('c', { seconds: null })], {
    date: addDays(TODAY, 12),
    ...over,
  });
const tooLong = (over) =>
  recital([act('a', { seconds: 3000 })], { date: addDays(TODAY, 12), target: 940, ...over });
const ran = (over = {}, run = {}) =>
  recital([act('a')], {
    date: TODAY,
    run: {
      zero: momentOf(TODAY, 900),
      planned: 180,
      plan: [{ itemId: 'a', at: 0, seconds: 180 }],
      rehearsal: false,
      marks: [{ itemId: 'a', from: momentOf(TODAY, 900), to: momentOf(TODAY, 909) }],
      endedAt: momentOf(TODAY, 909),
      seen: false,
      ...run,
    },
    ...over,
  });
const plan = (recitals, over = {}) =>
  planNudges({
    book: { recitals, house: HOUSE },
    now: NOON,
    memory: YES,
    settings: DEFAULT_SETTINGS,
    ...over,
  });

test('nothing without a yes, and nothing about nothing', () => {
  assert.deepEqual(plan([unknown()], { memory: { ...YES, answer: null } }), []);
  assert.deepEqual(plan([unknown()], { memory: { ...YES, answer: 'no' } }), []);
  assert.deepEqual(plan([]), []);
  assert.deepEqual(plan([recital([act('a')], { date: addDays(TODAY, 9) })]), []);
});

test('acts without a length, with the figures of the day it is shown', () => {
  const [n] = plan([unknown()]);
  assert.deepEqual([n.kind, n.recitalId, n.day], ['lengths', 'r1', addDays(TODAY, 2)]);
  assert.match(`${n.title} ${n.body}`, /Winter recital/);
  assert.match(`${n.title} ${n.body}`, /10 days/);
  assert.match(`${n.title} ${n.body}`, /2 acts/);
});

test('over the target, but only once every length is known', () => {
  assert.equal(plan([tooLong()])[0].kind, 'over');
  assert.match(plan([tooLong()])[0].body + plan([tooLong()])[0].title, /10 min/);
  const both = tooLong({ items: [act('a', { seconds: 3000 }), act('b', { seconds: null })] });
  assert.ok(plan([both]).every((n) => n.kind === 'lengths'));
});

test('the day after a recital that was run', () => {
  const [n] = plan([ran()], { now: momentOf(TODAY, 17 * 60) });
  assert.deepEqual([n.kind, n.day], ['after', addDays(TODAY, 1)]);
  assert.match(n.title + n.body, /6 min later/);
  assert.deepEqual(plan([ran({}, { seen: true })]), []);
  assert.deepEqual(plan([ran({}, { rehearsal: true })]), []);
  assert.deepEqual(plan([ran({}, { endedAt: null })]), []);
  assert.deepEqual(plan([ran({ date: addDays(TODAY, -5) })]), [], 'old news');
});

test('the sample is nobody’s recital', () => {
  assert.deepEqual(plan([unknown({ sample: true }), ran({ sample: true, id: 'r2' })]), []);
});

test('each kind has its own switch', () => {
  const off = (kind) => ({
    ...DEFAULT_SETTINGS,
    nudges: { ...DEFAULT_SETTINGS.nudges, [kind]: false },
  });
  assert.deepEqual(plan([unknown()], { settings: off('lengths') }), []);
  assert.deepEqual(plan([tooLong()], { settings: off('over') }), []);
  assert.deepEqual(plan([ran()], { settings: off('after') }), []);
});

test('at most one a day, days apart, and never more than three ahead', () => {
  const many = Array.from({ length: 6 }, (_, i) =>
    unknown({ id: `r${i}`, date: addDays(TODAY, 20) }),
  );
  const all = plan([...many, tooLong({ id: 'x', date: addDays(TODAY, 20) })]);
  assert.equal(all.length, RULES.ahead);
  assert.ok(daysBetween(all[0].day, all[1].day) >= RULES.gap);
  assert.ok(daysBetween(all[1].day, all[2].day) >= RULES.gapWhenIgnored);
  assert.notEqual(all[0].kind, all[1].kind, 'another subject when there is one');
});

test('two that were ignored make the next one wait longer', () => {
  const shown = [8, 4].map((ago) => ({
    kind: 'lengths',
    recitalId: 'old',
    line: 0,
    day: addDays(TODAY, -ago),
    at: momentOf(addDays(TODAY, -ago), 1080),
    fate: 'ignored',
  }));
  const [tired] = plan([unknown()], { memory: { ...YES, shown } });
  assert.equal(tired.day, addDays(TODAY, 3), 'seven days after the last one');
  const answered = shown.map((s) => ({ ...s, fate: 'answered' }));
  assert.equal(
    plan([unknown()], { memory: { ...YES, shown: answered } })[0].day,
    addDays(TODAY, 2),
  );
});

test('silence after three weeks without a visit', () => {
  const memory = { ...YES, lastVisit: addDays(TODAY, -RULES.silence) };
  assert.deepEqual(plan([unknown()], { memory }), []);
  const far = plan([unknown({ date: addDays(TODAY, 40) })]);
  assert.ok(far.every((n) => daysBetween(TODAY, n.day) < RULES.silence));
});

test('never on the day of a recital, and never once it has begun', () => {
  const other = recital([act('z')], { id: 'r9', date: addDays(TODAY, 2) });
  assert.equal(plan([unknown(), other])[0].day, addDays(TODAY, 3));
  assert.deepEqual(plan([unknown({ date: TODAY })]), []);
});

test('inside the waking hours, at the usual hour or the chosen one', () => {
  const hourOf = (n) => new Date(n.at).getHours();
  assert.equal(hourOf(plan([unknown()])[0]), 18, 'no habit yet');
  assert.equal(hourOf(plan([unknown()], { memory: { ...YES, hours: [10, 11, 10] } })[0]), 10);
  assert.equal(hourOf(plan([unknown()], { memory: { ...YES, hours: [23, 23, 23] } })[0]), 19);
  assert.equal(hourOf(plan([unknown()], { settings: { ...DEFAULT_SETTINGS, hour: 9 } })[0]), 9);
});

test('what stops being true is not planned again', () => {
  const fixed = unknown();
  const items = fixed.items.map((i) => ({ ...i, seconds: 100 }));
  assert.equal(plan([fixed]).length > 0, true);
  assert.deepEqual(plan([{ ...fixed, items }]), []);
});

test('lines take turns: the whole pool is heard before one comes back', () => {
  let memory = YES;
  const heard = [];
  for (let i = 0; i < LINES.lengths.length + 1; i += 1) {
    const [n] = plan([unknown({ id: `n${i}` })], { memory });
    heard.push(n.line);
    memory = {
      ...memory,
      shown: [
        ...memory.shown,
        {
          kind: n.kind,
          recitalId: n.recitalId,
          line: n.line,
          day: addDays(TODAY, -9),
          at: 1,
          fate: 'answered',
        },
      ],
    };
  }
  assert.equal(new Set(heard.slice(0, -1)).size, LINES.lengths.length);
  assert.notEqual(heard.at(-1), heard.at(-2));
});

test('the pools: six lines or more, all different, all filled in, and no student in them', () => {
  for (const kind of NUDGE_KINDS) {
    assert.ok(LINES[kind].length >= 6, kind);
    assert.equal(new Set(LINES[kind].map((l) => l.title + l.body)).size, LINES[kind].length);
    for (const { title, body } of LINES[kind]) {
      assert.doesNotMatch(title + body, /!|\p{Extended_Pictographic}|come back|miss you/iu);
      assert.match(title + body, /\{recital\}/);
    }
  }
  for (const n of [...plan([unknown()]), ...plan([tooLong()]), ...plan([ran()])])
    assert.doesNotMatch(n.title + n.body, /[{}]|Player|undefined|NaN/);
});

test('one act and one day are said in the singular', () => {
  const memory = { ...YES, lastVisit: addDays(TODAY, -5) };
  const one = recital([act('a', { seconds: null })], { date: addDays(TODAY, 2) });
  for (let line = 0; line < LINES.lengths.length; line += 1) {
    const shown = [
      { kind: 'lengths', recitalId: 'q', line, day: addDays(TODAY, -20), at: 1, fate: 'answered' },
    ];
    const [n] = plan([one], { memory: { ...memory, shown } });
    assert.doesNotMatch(n.title + n.body, /1 acts|1 days|1 act have/);
  }
});

test('memory: a visit judges what was shown, and only within two days counts as an answer', () => {
  const at = momentOf(TODAY, 1080);
  const waiting = { kind: 'lengths', recitalId: 'r1', line: 2, day: TODAY, at };
  const m = queued(YES, [waiting]);
  assert.equal(visit(m, at - 1).shown.length, 0, 'not shown yet');
  assert.equal(visit(m, at + 3_600_000).shown[0].fate, 'answered');
  assert.equal(visit(m, at + 60 * 3_600_000).shown[0].fate, 'ignored');
  assert.equal(visit(m, at + 1).queue.length, 0);
  const two = queued(YES, [waiting, { ...waiting, at: at + 86_400_000, day: addDays(TODAY, 1) }]);
  assert.deepEqual(
    visit(two, at + 90_000_000).shown.map((s) => s.fate),
    ['ignored', 'answered'],
    'only the newest can have been the reason',
  );
});

test('memory: the usual hour needs three days, and one visit a day counts', () => {
  assert.equal(usualHour([9, 10]), null);
  assert.equal(usualHour([9, 21, 10]), 10);
  let m = NO_MEMORY;
  for (const min of [600, 700]) m = visit(m, momentOf(TODAY, min));
  assert.deepEqual([m.hours, m.lastVisit], [[10], TODAY]);
});

test('memory that cannot be read is empty, never a crash and never a yes', () => {
  for (const text of [null, '', '{', '[]', '7', '{"shown":[{"kind":"x"}],"answer":"maybe"}']) {
    const m = readMemory(text);
    assert.deepEqual([m.answer, m.shown.length], [null, 0]);
  }
  assert.deepEqual(readMemory(JSON.stringify(YES)), YES);
  assert.equal(dayOf(new Date(NOON)), TODAY);
});
