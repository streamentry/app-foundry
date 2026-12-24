import test from 'node:test';
import assert from 'node:assert/strict';
import { addStop } from '../src/domain/ledger.ts';
import { planNudge, LINES, BANNED, renderLine } from '../src/domain/nudges.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { addDays } from '../src/domain/days.ts';
import { book2, stop, TODAY } from './kit.mjs';

const at = (day, hour, minute = 0) => new Date(`${day}T00:00:00`).setHours(hour, minute);

function waiting() {
  let b = book2();
  b = addStop(b, stop('s1', 'deli', '2026-11-02', [['milk', 7, 0]]), TODAY);
  b = addStop(b, stop('s2', 'cafe', '2026-12-20', [['milk', 3, 0]]), TODAY);
  return b;
}

const base = (over = {}) => ({
  book: waiting(),
  now: at(TODAY, 15),
  settings: DEFAULT_SETTINGS,
  history: [],
  lastOpenDay: TODAY,
  usualHour: 7,
  permitted: true,
  ...over,
});

test('plans one nudge about crates that have waited past the limit, a few days ahead', () => {
  const n = planNudge(base());
  assert.equal(n.kind, 'overdue');
  assert.equal(n.day, addDays(TODAY, 3));
  assert.equal(new Date(n.fireAt).getHours(), 8, 'an early usual hour is moved out of quiet hours');
  assert.equal(n.values.customers, 1);
  assert.equal(n.values.crates, 7);
  assert.equal(n.values.days, 52 + 3, 'the age it will have on the day it fires');
});

test('plans nothing without permission, with every type off, or with nothing waiting', () => {
  assert.equal(planNudge(base({ permitted: false })), null);
  assert.equal(
    planNudge(base({ settings: { ...DEFAULT_SETTINGS, nudgeOverdue: false, nudgeTally: false } })),
    null,
  );
  assert.equal(planNudge(base({ book: book2() })), null);
});

test('falls back to the weekly tally when nothing is overdue but crates are out', () => {
  let b = book2();
  b = addStop(
    b,
    stop('s1', 'cafe', '2026-12-20', [
      ['milk', 3, 0],
      ['bread', 2, 0],
    ]),
    TODAY,
  );
  const n = planNudge(base({ book: b }));
  assert.equal(n.kind, 'tally');
  assert.equal(n.day, '2026-12-27', 'a week after the last stop');
  assert.deepEqual(n.values, { customers: 1, crates: 5, days: 7, limit: 28 });
  assert.equal(
    planNudge(base({ book: b, settings: { ...DEFAULT_SETTINGS, nudgeTally: false } })),
    null,
  );
});

test('keeps at least three days between nudges and never two in one day', () => {
  const n = planNudge(base({ history: [{ day: addDays(TODAY, 2), kind: 'overdue', line: 0 }] }));
  assert.equal(n.day, addDays(TODAY, 5));
});

test('uses the usual hour inside the day and clamps late hours', () => {
  assert.equal(new Date(planNudge(base({ usualHour: 14 })).fireAt).getHours(), 14);
  assert.equal(new Date(planNudge(base({ usualHour: 23 })).fireAt).getHours(), 20);
  assert.equal(new Date(planNudge(base({ usualHour: null })).fireAt).getHours(), 10);
  assert.equal(
    new Date(
      planNudge(base({ settings: { ...DEFAULT_SETTINGS, nudgeHour: 17 } })).fireAt,
    ).getHours(),
    17,
    'a chosen hour wins over the habit',
  );
});

test('backs off after two ignored nudges and stops after three quiet weeks', () => {
  const ignored = [
    { day: addDays(TODAY, -9), kind: 'overdue', line: 0 },
    { day: addDays(TODAY, -5), kind: 'overdue', line: 1 },
  ];
  assert.equal(planNudge(base({ history: ignored, lastOpenDay: addDays(TODAY, -12) })), null);
  assert.notEqual(planNudge(base({ history: ignored, lastOpenDay: addDays(TODAY, -6) })), null);
  assert.equal(planNudge(base({ lastOpenDay: addDays(TODAY, -22) })), null);
});

test('never repeats the last line of the same kind, and walks the whole pool', () => {
  const seen = new Set();
  let history = [];
  for (let i = 0; i < 12; i += 1) {
    const n = planNudge(
      base({ history, lastOpenDay: addDays(TODAY, i * 4), now: at(addDays(TODAY, i * 4), 15) }),
    );
    assert.ok(n, `round ${i}`);
    const last = history.filter((h) => h.kind === n.kind).at(-1);
    if (last) assert.notEqual(n.line, last.line);
    seen.add(n.line);
    history = [...history, { day: n.day, kind: n.kind, line: n.line }];
  }
  assert.equal(seen.size, LINES.overdue.length);
});

test('every line is short, in pool of six or more, free of banned phrasing and names no customer', () => {
  for (const kind of ['overdue', 'tally']) {
    assert.ok(LINES[kind].length >= 6, kind);
    assert.equal(new Set(LINES[kind].map((l) => l.body)).size, LINES[kind].length);
    for (const l of LINES[kind]) {
      const text = renderLine(l, { customers: 3, crates: 41, days: 30, limit: 28 });
      assert.ok(text.title.length <= 40, text.title);
      assert.ok(text.body.length <= 110, text.body);
      assert.doesNotMatch(text.title + text.body, /\{|\}/, 'no unfilled placeholder');
      for (const b of BANNED) assert.doesNotMatch((text.title + ' ' + text.body).toLowerCase(), b);
    }
  }
  const one = renderLine(LINES.overdue[0], { customers: 1, crates: 1, days: 30, limit: 28 });
  assert.doesNotMatch(one.title + one.body, /1 customers|1 crates/);
});
