import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { finishBack, settle, shoot } from '../src/core/hire.ts';
import { LINES } from '../src/core/lines.ts';
import { BLANK, inspectMemory, onVisit, scheduled, usualHour } from '../src/core/memory.ts';
import { AHEAD, planNudges } from '../src/core/nudge.ts';
import { USUAL } from '../src/core/settings.ts';
import { at, dayOf, daysBetween, plusDays } from '../src/core/time.ts';
import { allBack, away, fresh, HOUR, must, NOW, returned, shotFor } from './support/hires.mjs';

const TODAY = dayOf(NOW);
const day = (n, hour = 10) => at(plusDays(TODAY, n), hour);
const usd = { minor: 20000, mark: '$', places: 2 };
const plan = (hires, over = {}) =>
  planNudges({
    hires,
    settings: USUAL,
    now: NOW,
    lastVisit: NOW,
    usualHour: null,
    ignored: 0,
    told: [],
    ...over,
  });
const only = (kind) => ({
  ...USUAL,
  nudges: { due: kind === 'due', deposit: kind === 'deposit', clear: kind === 'clear' },
});

test('a hire that is due speaks the day before, with the views still to match', () => {
  let h = away(1, 8, { dueAt: day(5) });
  h = must(shoot(h, 'back', h.views[0].id, shotFor(h)));
  const [n, ...rest] = plan([h]);
  assert.equal(rest.length, 0);
  assert.equal(n.kind, 'due');
  assert.equal(dayOf(n.at), plusDays(TODAY, 4));
  assert.match(`${n.title} ${n.body}`, /7 views/);
  assert.match(`${n.title} ${n.body}`, /Mini excavator/);
});

test('a hire due tomorrow still speaks today when the hour has not passed', () => {
  assert.equal(plan([away(1, 1, { dueAt: day(1) })]).length, 1);
  assert.equal(plan([away(1, 1, { dueAt: day(1) })], { now: at(TODAY, 19) }).length, 0);
  assert.equal(plan([away(1, 1, { dueAt: day(0, 20) })]).length, 0);
});

test('nothing speaks about a hire that is collecting, matched, returned or without a due time', () => {
  const due = { dueAt: day(5) };
  assert.equal(plan([fresh(1, 1, due), away(2, 1), returned(NOW, 3, 1, due)]).length, 0);
});

test('an open deposit speaks after the chosen days, at most three times, and stops when settled', () => {
  const h = returned(NOW, 1, 1, { deposit: usd });
  const nudges = plan([h], { settings: { ...USUAL, depositDays: 3 } });
  assert.equal(dayOf(nudges[0].at), plusDays(TODAY, 3));
  assert.ok(nudges.length <= 3);
  assert.match(`${nudges[0].title} ${nudges[0].body}`, /\$200\.00/);
  const told = [1, 2, 3].map((n) => ({
    kind: 'deposit',
    hire: h.id,
    line: n,
    day: plusDays(TODAY, -40 + n * 5),
  }));
  assert.equal(plan([{ ...h, backAt: day(-60) }], { told }).length, 0);
  assert.equal(
    plan([must(settle(h, { kind: 'kept', at: NOW }))], { settings: only('deposit') }).length,
    0,
  );
});

test('old pictures speak 90 days after a hire closed, once in 60 days, with their size', () => {
  const h = returned(day(-100), 1, 2);
  const [n, ...rest] = plan([h]);
  assert.equal(rest.length, 0);
  assert.equal(n.kind, 'clear');
  assert.match(`${n.title} ${n.body}`, /1\.2 MB/);
  const told = [{ kind: 'clear', hire: h.id, line: 0, day: plusDays(TODAY, -30) }];
  assert.equal(plan([h], { told }).length, 0);
  assert.equal(plan([returned(day(-10), 2, 1)]).length, 0);
});

const many = () => [
  ...Array.from({ length: 6 }, (_, i) => away(10 + i, 2, { dueAt: day(3 + i) })),
  ...Array.from({ length: 6 }, (_, i) => returned(day(-20 - i), 20 + i, 1, { deposit: usd })),
  ...Array.from({ length: 6 }, (_, i) => returned(day(-120 - i), 30 + i, 1)),
];

test('never two on one day, never before eight or after twenty, and a bounded number ahead', () => {
  for (const hour of [0, 8, 14, 20, 23])
    for (const usual of [null, 3, 12, 23]) {
      const nudges = plan(many(), {
        now: at(TODAY, hour),
        lastVisit: at(TODAY, hour),
        usualHour: usual,
      });
      assert.ok(nudges.length > 0 && nudges.length <= AHEAD);
      const days = nudges.map((n) => dayOf(n.at));
      assert.equal(new Set(days).size, days.length);
      for (const n of nudges) {
        const h = new Date(n.at).getHours();
        assert.ok(h >= 8 && h <= 20);
        assert.ok(n.at > at(TODAY, hour));
      }
    }
});

test('nudges without a date keep three days between them, and more after silence', () => {
  const list = many().slice(6);
  const gaps = (ignored) => {
    const days = plan(list, { ignored }).map((n) => dayOf(n.at));
    return days.slice(1).map((d, i) => daysBetween(days[i], d));
  };
  assert.ok(gaps(0).every((g) => g >= 3));
  assert.ok(gaps(2)[0] >= 9);
  const told = [{ kind: 'clear', hire: 'x', line: 0, day: TODAY }];
  assert.ok(daysBetween(TODAY, dayOf(plan(list, { told })[0].at)) >= 3);
});

test('three weeks after the last visit only a due date speaks', () => {
  const nudges = plan([...many().slice(6), away(1, 1, { dueAt: day(40) })], { ignored: 4 });
  assert.equal(nudges.at(-1).kind, 'due');
  for (const n of nudges.filter((x) => x.kind !== 'due')) assert.ok(n.at < day(22, 0));
});

test('a due date is never crowded out by the other kinds', () => {
  const nudges = plan([...many().slice(6), away(1, 1, { dueAt: day(30) })]);
  assert.ok(nudges.some((n) => n.kind === 'due'));
});

test('each kind has its own switch, and the hour is the chosen or the usual one', () => {
  for (const kind of ['due', 'deposit', 'clear'])
    assert.deepEqual(
      [...new Set(plan(many(), { settings: only(kind) }).map((n) => n.kind))],
      [kind],
    );
  assert.equal(new Date(plan(many(), { usualHour: 12 })[0].at).getHours(), 12);
  const chosen = { ...USUAL, hour: 19 };
  assert.equal(new Date(plan(many(), { settings: chosen, usualHour: 12 })[0].at).getHours(), 19);
});

test('no line comes twice in a row and every line is reached', () => {
  const h = (n) => away(n, 1, { dueAt: day(3) });
  let told = [];
  const seen = new Set();
  for (let i = 0; i < LINES.due.length; i += 1) {
    const [n] = plan([h(1)], { told });
    assert.notEqual(n.line, told.at(-1)?.line);
    seen.add(n.line);
    told = [...told, { kind: 'due', hire: `${i}`, line: n.line, day: plusDays(TODAY, -30 + i) }];
  }
  assert.equal(seen.size, LINES.due.length);
});

test('every kind has six lines or more, all different, short, and as written in DESIGN.md', () => {
  const design = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  for (const [kind, lines] of Object.entries(LINES)) {
    assert.ok(lines.length >= 6, kind);
    assert.equal(new Set(lines.map((l) => l.title)).size, lines.length);
    for (const { title, body } of lines) {
      assert.ok(design.includes(`"${title}" / "${body}"`), `${title} is not in DESIGN.md`);
      assert.doesNotMatch(
        title + body,
        /!|miss you|hurry|proof|evidence|\p{Extended_Pictographic}/iu,
      );
      assert.ok(title.length <= 45 && body.length <= 110);
    }
  }
});

test('no placeholder is left in any line of any kind', () => {
  for (const kind of ['due', 'deposit', 'clear'])
    LINES[kind].forEach((_, line) => {
      const told = [{ kind, hire: 'x', line: line - 1, day: plusDays(TODAY, -90) }];
      const [n] = plan(many(), { settings: only(kind), told: line === 0 ? [] : told });
      assert.equal(n.line, line);
      assert.doesNotMatch(n.title + n.body, /[{}]|undefined|NaN/);
    });
});

test('memory: a nudge followed by a visit within two days resets the count, silence adds to it', () => {
  const [n] = plan([away(1, 1, { dueAt: day(5) })]);
  const waiting = scheduled(BLANK, [n]);
  assert.equal(waiting.waiting.length, 1);
  const soon = onVisit(waiting, n.at + 5 * HOUR);
  assert.equal(soon.ignored, 0);
  assert.equal(soon.told.length, 1);
  assert.equal(soon.waiting.length, 0);
  assert.equal(onVisit(waiting, n.at + 80 * HOUR).ignored, 1);
  assert.equal(onVisit(waiting, n.at - HOUR).told.length, 0, 'not shown yet');
});

test('memory: the usual hour is the middle of recent opening hours, and odd data is refused', () => {
  assert.equal(usualHour([]), null);
  assert.equal(usualHour([9, 17, 18]), 17);
  let m = BLANK;
  for (let i = 0; i < 40; i += 1) m = onVisit(m, NOW + i * 24 * HOUR);
  assert.ok(m.hours.length <= 15);
  assert.deepEqual(inspectMemory(JSON.parse(JSON.stringify(m))), m);
  assert.equal(inspectMemory({ ...m, ignored: -1 }), null);
  assert.equal(inspectMemory({ ...m, answer: 'maybe' }), null);
});

test('a finished return cancels its due nudge because the plan is made again', () => {
  const h = away(1, 1, { dueAt: day(5) });
  assert.equal(plan([h]).length, 1);
  assert.equal(plan([must(finishBack(allBack(h), NOW))]).length, 0);
});
