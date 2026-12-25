import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, atHour, dayOf, daysBetween, isDay } from '../src/domain/days.ts';
import { LINES } from '../src/domain/nudgeLines.ts';
import {
  NO_MEMORY,
  readMemory,
  remember,
  settle,
  usualHour,
  visit,
} from '../src/domain/nudgeMemory.ts';
import { NUDGE_KINDS, planNudge, RULES } from '../src/domain/nudges.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { line, shoulder, shut, test1, TODAY } from './kit.mjs';

const plan = (tests, over = {}) => {
  const today = over.today ?? TODAY;
  return planNudge({
    tests,
    today,
    now: atHour(today, 12),
    lastVisit: today,
    usualHour: null,
    settings: { ...DEFAULT_SETTINGS, nudgeHour: 17, ...over.settings },
    history: [],
    allowed: true,
    ...over.input,
  });
};
const good = shut({ lines: [line('cut', 'Roast', 9_000, 2_000)] });
const under = shut({
  lines: [line('cut', 'Roast', 5_000, 2_000), line('cut', 'Neck', 4_000, 500)],
});
const shown = (kind, subject, day, fate = 'answered', number = 0) => ({
  kind,
  subject,
  line: number,
  day,
  at: atHour(day, 17),
  fate,
});

test('days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-03-01', '2026-04-01'), 31);
  assert.equal(dayOf(new Date(atHour('2026-07-05', 20))), '2026-07-05');
  for (const bad of ['2026-02-29', '26-1-1', '', null, 5]) assert.equal(isDay(bad), false);
});

test('an open ticket with weight left is mentioned the next day', () => {
  const n = plan([shoulder()]);
  assert.deepEqual([n.kind, n.subject, n.day], ['open', 't1', addDays(TODAY, 1)]);
  assert.match(`${n.title} ${n.body}`, /0\.500 kg/);
  assert.equal(new Date(n.at).getHours(), 17);
});

test('a ticket that balances, is over or is closed is not', () => {
  assert.equal(plan([shoulder({ weight: 9_500, lines: shoulder().lines })])?.kind, undefined);
  assert.equal(plan([shoulder({ weight: 9_000 })]), null);
  assert.equal(plan([good]), null);
});

test('a cut under break-even in the newest test of its item', () => {
  const n = plan([under]);
  assert.equal(n.kind, 'under');
  assert.match(`${n.title} ${n.body}`, /Neck/);
  assert.match(`${n.title} ${n.body}`, /£5\.00/);
  assert.match(`${n.title} ${n.body}`, /£8\.89/);
  const newer = { ...good, id: 't2', createdAt: 9 };
  assert.equal(plan([under, newer]), null, 'the newer test is fine');
  assert.equal(plan([under], { settings: { method: 'value' } }), null, 'by value nothing is under');
});

test('numbers gone stale, counted on the day the nudge is read', () => {
  const old = { ...good, date: addDays(TODAY, -60), touchedOn: addDays(TODAY, -60) };
  const n = plan([old], { settings: { staleWeeks: 8 } });
  assert.equal(n.kind, 'stale');
  assert.match(`${n.title} ${n.body}`, /8 weeks/);
  assert.equal(plan([old], { settings: { staleWeeks: 14 } }), null);
  const running = test1({ id: 'new', status: 'open', weight: 5, lines: [line('cut', 'x', 5)] });
  assert.equal(
    plan([old, running], { settings: { staleWeeks: 8 } }),
    null,
    'it is being tested now',
  );
});

test('switches, permission and an empty book', () => {
  assert.equal(plan([]), null);
  assert.equal(plan([shoulder()], { input: { allowed: false } }), null);
  const nudges = { open: false, stale: true, under: true };
  assert.equal(plan([shoulder()], { settings: { nudges } }), null);
});

test('days apart, further apart after two that were ignored, silent after four weeks', () => {
  const tests = [shoulder(), under].map((t, i) => ({
    ...t,
    id: `t${i}`,
    item: `Item ${i}`,
    touchedOn: '2026-12-01',
  }));
  const visited = (history) => plan(tests, { input: { history } }).day;
  const yesterday = addDays(TODAY, -1);
  assert.equal(visited([shown('stale', 'z', yesterday)]), addDays(yesterday, RULES.gap));
  const ignored = [
    shown('stale', 'z', addDays(TODAY, -5), 'ignored'),
    shown('stale', 'y', yesterday, 'ignored'),
  ];
  assert.equal(visited(ignored), addDays(yesterday, RULES.gapWhenIgnored));
  const away = (days) => plan(tests, { input: { lastVisit: addDays(TODAY, -days) } });
  assert.equal(away(RULES.silence - 2)?.day, TODAY);
  assert.equal(away(RULES.silence), null);
});

test('never outside 8:00 to 21:00, never in the past, never twice a day', () => {
  for (const hour of [0, 5, 7, 8, 13, 20, 21, 23]) {
    const n = plan([shoulder()], { settings: { nudgeHour: null }, input: { usualHour: hour } });
    const at = new Date(n.at).getHours();
    assert.ok(at >= 8 && at <= 20, `${hour} became ${at}`);
  }
  const late = plan([shoulder({ touchedOn: '2026-12-01' })], {
    input: { now: atHour(TODAY, 19), lastVisit: '2026-12-10' },
  });
  assert.equal(late.day, addDays(TODAY, 1));
  assert.ok(RULES.gap >= 2);
});

test('the same subject rests, and another kind goes first', () => {
  const tests = [shoulder(), { ...under, id: 't2', item: 'Brisket' }];
  const history = [shown('open', 't1', addDays(TODAY, -4))];
  assert.equal(plan(tests, { input: { history } }).kind, 'under');
  assert.equal(
    plan([shoulder()], { input: { history } }).day,
    addDays(TODAY, -4 + RULES.sameSubject),
  );
});

test('history from days that have not come yet is ignored', () => {
  const history = [shown('open', 't1', addDays(TODAY, 300))];
  assert.equal(plan([shoulder()], { input: { history } }).day, addDays(TODAY, 1));
});

test('every line of a kind is heard before one comes back, and none twice in a row', () => {
  let history = [];
  let last = null;
  const heard = new Set();
  let day = TODAY;
  for (let i = 0; i < LINES.open.length * 2; i += 1) {
    const n = plan([shoulder({ id: `t${i}` })], { today: day, input: { history } });
    assert.notEqual(n.line, last);
    last = n.line;
    if (i < LINES.open.length) heard.add(n.line);
    history = [...history, shown('open', n.subject, n.day, 'answered', n.line)];
    day = n.day;
  }
  assert.equal(heard.size, LINES.open.length);
});

test('the lines: six or more per kind, all different, short, dry', () => {
  const all = NUDGE_KINDS.flatMap((k) => {
    assert.ok(LINES[k].length >= 6, k);
    return LINES[k];
  });
  assert.equal(new Set(all.map((l) => l.title)).size, all.length);
  assert.equal(new Set(all.map((l) => l.body)).size, all.length);
  for (const { title, body } of all) {
    assert.ok(title.length <= 48, title);
    assert.ok(body.length <= 110, body);
    assert.doesNotMatch(
      title + body,
      /!|miss you|come back|don't forget|\p{Extended_Pictographic}/iu,
    );
  }
  const words = { item: 'X', left: 'X', cut: 'X', price: 'X', needs: 'X', weeks: 'X' };
  for (const { title, body } of all)
    for (const [, key] of (title + body).matchAll(/\{(\w+)\}/g)) assert.ok(key in words, key);
});

test('no filled line is left with a hole or a very long name', () => {
  const item = 'Whole forequarter of beef, bone in, from the far farm by the river';
  for (let i = 0; i < 7; i += 1) {
    for (const t of [shoulder({ item }), { ...under, item }]) {
      const history = [
        shown('open', 'q', '2026-12-01', 'answered', i),
        shown('under', 'q', '2026-12-05', 'answered', i),
      ];
      const n = plan([t], { input: { history } });
      assert.doesNotMatch(n.title + n.body, /[{}]|undefined|NaN/);
      assert.ok(n.title.length < 90 && n.body.length < 170, n.title + n.body);
    }
  }
});

test('memory: shown, answered, ignored, and the usual hour', () => {
  const nudge = plan([shoulder()]);
  let m = remember(NO_MEMORY, nudge);
  assert.equal(remember(m, nudge), m, 'nothing new, nothing written');
  assert.equal(settle(m, nudge.at - 1), m);
  m = settle(m, nudge.at);
  assert.deepEqual([m.waiting, m.history.at(-1).fate], [null, 'open']);
  assert.equal(visit(m, nudge.at + 3_600_000).history.at(-1).fate, 'answered');
  assert.equal(visit(m, nudge.at + 4 * 86_400_000).history.at(-1).fate, 'ignored');
  assert.equal(usualHour([9, 10]), null);
  assert.equal(usualHour([9, 22, 10]), 10);
  assert.deepEqual(readMemory(JSON.stringify(m)), m);
  for (const bad of [null, '', '{', '[]', '7', '{"history":[{"kind":"x"}],"hours":[99,"a"]}'])
    assert.deepEqual(readMemory(bad), NO_MEMORY);
});
