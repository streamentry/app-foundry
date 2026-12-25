import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINES } from '../src/model/nudgeLines.ts';
import { planNudges } from '../src/model/nudge.ts';
import { NO_MEMORY, readMemory, usualHour, visit } from '../src/model/memory.ts';
import { FIRST_PREFS } from '../src/model/prefs.ts';
import { between, plus } from '../src/model/days.ts';
import { batch, mapped, NOW, put, roof, TODAY } from './kit.mjs';

/** What a nudge never says. Every line is tested against these. */
const BANNED = [
  /!/,
  /miss(ed)? you|come back|welcome back/i,
  /streak|reward|don.t forget|last chance|hurry up|act now/i,
  /guarantee|complian|warranty|certif/i,
  /\p{Extended_Pictographic}/u,
];

const DAY = 86_400_000;
const half = () => put(roof('xxxx'), 0, 0, 'JKM240001');
const seen = { ...NO_MEMORY, answer: 'yes', lastVisit: TODAY };
const plan = (jobs, over = {}) =>
  planNudges({ jobs, prefs: FIRST_PREFS, memory: seen, now: NOW, allowed: true, ...over });
const days = (list) => list.map((n) => between(TODAY, n.day));
const many = (id, n = 45) => ({
  ...mapped('x'.repeat(15) + (' ' + 'x'.repeat(15)).repeat(n / 15 - 1)),
  id,
});

test('nothing without a yes, without permission, or with nothing to say', () => {
  assert.deepEqual(plan([half()], { memory: { ...seen, answer: null } }), []);
  assert.deepEqual(plan([half()], { memory: { ...seen, answer: 'no' } }), []);
  assert.deepEqual(plan([half()], { allowed: false }), []);
  assert.deepEqual(plan([]), []);
  assert.deepEqual(plan([roof('xx')]), [], 'a roof that was only drawn is no unfinished work');
  assert.deepEqual(plan([{ ...mapped('xx'), sentAt: NOW }]), []);
});

test('a half mapped roof is brought up after a few days, with its own number', () => {
  const [first] = plan([half()]);
  assert.equal(first.kind, 'gaps');
  assert.equal(between(TODAY, first.day), 3);
  assert.match(`${first.title} ${first.body}`, /3 places without a serial/);
});

test('a finished map that was never handed over', () => {
  const [n, ...rest] = plan([mapped('xxxx')]);
  assert.equal(n.kind, 'unsent');
  assert.match(`${n.title} ${n.body}`, /\b4\b/);
  assert.equal(rest.length, 0, 'the same thing is not said twice');
  const changed = { ...mapped('xx'), sentAt: NOW - DAY, changedAt: NOW };
  assert.equal(plan([changed])[0].kind, 'unsent', 'a copy from before a change is out of date');
});

test('serials in no backup are counted from the last backup on', () => {
  const sent = { ...many('a'), sentAt: NOW };
  assert.equal(plan([sent])[0].kind, 'copy');
  assert.match(plan([sent])[0].title + plan([sent])[0].body, /45 serials/);
  assert.deepEqual(plan([sent], { memory: { ...seen, copiedAt: NOW + 1 } }), []);
  assert.deepEqual(plan([{ ...mapped('xx'), sentAt: NOW }]), [], 'two serials are no reason');
});

test('each unanswered one makes the next rarer, and four weeks of silence end it', () => {
  const jobs = [1, 2, 3, 4, 5].map((n) => ({ ...half(), id: `j${n}` }));
  assert.deepEqual(days(plan(jobs)), [3, 10, 24]);
  const past = (answered) => [
    { at: NOW - 9 * DAY, kind: 'gaps', line: 0, subject: 'gaps:x', answered },
  ];
  assert.deepEqual(days(plan(jobs, { memory: { ...seen, past: past(false) } })), [7, 21]);
  assert.deepEqual(days(plan(jobs, { memory: { ...seen, past: past(true) } })), [3, 10, 24]);
  const ignored = [...past(false), ...past(false), ...past(false), ...past(false)];
  assert.deepEqual(days(plan(jobs, { memory: { ...seen, past: ignored } })), [14, 28]);
});

test('never two on one day, never closer than three days to the last one', () => {
  const past = [{ at: NOW - DAY, kind: 'copy', line: 0, subject: 'copy', answered: true }];
  const list = plan([half(), mapped('xx'), many('c')], { memory: { ...seen, past } });
  assert.ok(list.length >= 2);
  assert.ok(between(plus(TODAY, -1), list[0].day) >= 3);
  for (let i = 1; i < list.length; i += 1) assert.ok(between(list[i - 1].day, list[i].day) >= 3);
});

test('the same subject rests for 30 days', () => {
  const past = [
    { at: NOW - 20 * DAY, kind: 'gaps', line: 0, subject: 'gaps:job1', answered: true },
  ];
  assert.deepEqual(days(plan([half()], { memory: { ...seen, past } })), [10]);
});

test('quiet hours hold for any wish and any habit', () => {
  const hour = (over) => new Date(plan([half()], over)[0].at).getHours();
  assert.equal(hour({ prefs: { ...FIRST_PREFS, hour: 3 } }), 8);
  assert.equal(hour({ prefs: { ...FIRST_PREFS, hour: 23 } }), 19);
  assert.equal(hour({ prefs: { ...FIRST_PREFS, hour: 12 } }), 12);
  assert.equal(hour({ memory: { ...seen, hours: [6, 6, 6] } }), 8);
  assert.equal(hour({ memory: { ...seen, hours: [16, 16, 9] } }), 16);
  assert.equal(hour({}), 17);
});

test('each kind can be switched off by itself', () => {
  const jobs = [half(), { ...mapped('xx'), id: 'b' }, { ...many('c'), sentAt: NOW }];
  const kinds = (off) =>
    new Set(plan(jobs, { prefs: { ...FIRST_PREFS, [off]: false } }).map((n) => n.kind));
  assert.equal(new Set(plan(jobs).map((n) => n.kind)).size, 3, 'kinds take turns');
  for (const off of ['gaps', 'unsent', 'copy']) assert.equal(kinds(off).has(off), false);
});

test('the sample never causes a reminder', () => {
  assert.deepEqual(plan([{ ...half(), sample: true }]), []);
});

test('lines rotate and never come twice in a row', () => {
  const past = (line) => [{ at: NOW - 40 * DAY, kind: 'gaps', line, subject: 'x', answered: true }];
  const count = LINES.gaps.length;
  for (let line = 0; line < count; line += 1)
    assert.equal(
      plan([half()], { memory: { ...seen, past: past(line) } })[0].line,
      (line + 1) % count,
    );
  const gaps = plan([1, 2, 3].map((n) => ({ ...half(), id: `j${n}` })));
  assert.equal(new Set(gaps.map((n) => n.line)).size, gaps.length);
});

test('opening the app settles what fired: answered if it was fresh, ignored if not', () => {
  const waiting = [
    {
      at: NOW - 9 * DAY,
      day: plus(TODAY, -9),
      hour: 10,
      kind: 'gaps',
      line: 0,
      subject: 'a',
      title: '',
      body: '',
    },
    {
      at: NOW - DAY,
      day: plus(TODAY, -1),
      hour: 10,
      kind: 'copy',
      line: 1,
      subject: 'copy',
      title: '',
      body: '',
    },
    {
      at: NOW + DAY,
      day: plus(TODAY, 1),
      hour: 10,
      kind: 'copy',
      line: 2,
      subject: 'copy',
      title: '',
      body: '',
    },
  ];
  const m = visit({ ...NO_MEMORY, waiting }, NOW);
  assert.deepEqual(
    m.past.map((p) => p.answered),
    [false, true],
  );
  assert.equal(m.waiting.length, 1);
  assert.equal(m.lastVisit, TODAY);
  assert.deepEqual(visit(m, NOW).hours, m.hours, 'a second visit on a day is no second habit');
});

test('memory that cannot be read is empty memory, and a no stays a no', () => {
  assert.deepEqual(readMemory('{'), NO_MEMORY);
  assert.equal(readMemory('{"answer":"no","past":5}').answer, 'no');
  const m = visit({ ...seen, waiting: plan([half()]), copiedAt: 5 }, NOW);
  assert.deepEqual(readMemory(JSON.stringify(m)), m);
  assert.equal(usualHour([8, 9]), null);
});

test('every line reads as written by a person who has been on a roof', () => {
  for (const [kind, lines] of Object.entries(LINES)) {
    assert.ok(lines.length >= 6, kind);
    assert.equal(new Set(lines.map((l) => l.title)).size, lines.length);
    for (const l of lines) {
      const text = `${l.title} ${l.body}`;
      for (const word of BANNED) assert.doesNotMatch(text, word, text);
      assert.ok(l.title.length <= 40 && l.body.length <= 120, text);
    }
  }
});

test('one of anything reads as English in every line', () => {
  const jobs = [put(roof('xx'), 0, 0, batch(1)), { ...mapped('x'), id: 'one' }];
  for (const kind of ['gaps', 'unsent'])
    LINES[kind].forEach((_, line) => {
      const past = [{ at: NOW - 60 * DAY, kind, line: line - 1, subject: 'x', answered: true }];
      const n = plan(jobs, { memory: { ...seen, past } }).find((x) => x.kind === kind);
      const text = `${n.title}. ${n.body}`;
      assert.doesNotMatch(
        text,
        /[{}]|undefined|\b1 (places|modules|serials|days)\b|Mill Lane/,
        text,
      );
    });
});
