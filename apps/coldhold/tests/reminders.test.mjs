import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildReading } from '../src/domain/readings.ts';
import { isOpenAt, mergeHistory, NUDGE_LINES, NUDGE_TRIGGERS, parseHistory, planChecks, planNudges, usualMinute } from '../src/domain/reminderPlan.ts';
import { anyReminder, parseReminderSettings, REMINDERS_OFF, REMINDERS_ON } from '../src/domain/reminderSettings.ts';
import { makeUnit } from '../src/domain/units.ts';
import { en } from '../src/i18n/en.ts';
import { NUDGE_KEYS } from '../src/i18n/nudgeKeys.ts';

const day = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const NOW = day(10, 12);
const unit = (id, hours = 4, max = 50) => makeUnit({ id, name: id, kind: 'cold', minTenths: null, maxTenths: max, intervalHours: hours });
let n = 0;
const read = (u, tenths, at) => buildReading({ id: `r${++n}`, unit: u, tenths, initials: 'JD', now: at, action: tenths > 50 ? 'Other' : undefined });
const at = (ms) => { const d = new Date(ms); return [d.getDate(), d.getHours(), d.getMinutes()]; };
const input = (extra) => ({ units: [], latest: new Map(), recent: [], settings: REMINDERS_ON, history: [], now: NOW, ...extra });

test('settings: unreadable or partial values never switch a reminder on', () => {
  assert.equal(anyReminder(REMINDERS_OFF), false);
  assert.deepEqual(parseReminderSettings(null), REMINDERS_OFF);
  assert.deepEqual(parseReminderSettings('{'), REMINDERS_OFF);
  assert.deepEqual(parseReminderSettings('{"checks":"yes","openFrom":99999}'), REMINDERS_OFF);
  assert.deepEqual(parseReminderSettings(JSON.stringify(REMINDERS_ON)), REMINDERS_ON);
});

test('kitchen hours can cross midnight, and equal times mean always open', () => {
  assert.equal(isOpenAt(600, { openFrom: 480, openTo: 1320 }), true);
  assert.equal(isOpenAt(1320, { openFrom: 480, openTo: 1320 }), false);
  assert.equal(isOpenAt(60, { openFrom: 1020, openTo: 120 }), true);
  assert.equal(isOpenAt(600, { openFrom: 1020, openTo: 120 }), false);
  assert.equal(isOpenAt(3, { openFrom: 0, openTo: 0 }), true);
});

test('checks due close together share one reminder; closed hours wait for opening', () => {
  const [a, b, c] = [unit('a'), unit('b'), unit('c', 12)];
  const latest = new Map([['a', read(a, 30, day(10, 11))], ['b', read(b, 30, day(10, 11, 20))], ['c', read(c, 30, day(10, 11))]]);
  const plan = planChecks(input({ units: [a, b, c], latest }));
  assert.deepEqual(at(plan[0].fireAt), [10, 15, 0]);
  assert.deepEqual(plan[0].unitIds, ['a', 'b']);
  assert.deepEqual(at(plan[1].fireAt), [11, 8, 0], '23:00 is closed, so opening time');
  assert.deepEqual([...plan[1].unitIds].sort(), ['a', 'b', 'c']);
  assert.deepEqual(plan.slice(1).map((p) => at(p.fireAt)[0]), [11, 12, 13], 'three openings, then silence');
});

test('no check reminders before the first reading, when switched off, or for units without limits', () => {
  const a = unit('a');
  assert.deepEqual(planChecks(input({ units: [a] })), []);
  const latest = new Map([['a', read(a, 30, NOW)]]);
  assert.deepEqual(planChecks(input({ units: [a], latest, settings: REMINDERS_OFF })), []);
  const blank = makeUnit({ id: 'x', name: 'x', kind: 'cold', minTenths: null, maxTenths: null, intervalHours: 4 });
  assert.deepEqual(planChecks(input({ units: [blank], latest })), []);
});

test('follow-ups: an open recheck comes first, at the usual time, then a quiet log, at least two days apart', () => {
  const a = unit('a');
  const recent = [read(a, 80, day(10, 11)), read(a, 30, day(9, 11)), read(a, 30, day(8, 10, 30))];
  const plan = planNudges(input({ units: [a], latest: new Map([['a', recent[0]]]), recent }));
  assert.deepEqual(plan.map((p) => p.trigger), ['recheck', 'quiet', 'quiet']);
  assert.deepEqual(at(plan[0].fireAt), [11, 11, 0]);
  for (let i = 1; i < plan.length; i += 1) assert.ok(plan[i].fireAt - plan[i - 1].fireAt >= 2 * 86_400_000 - 3_600_000);
  assert.equal(plan[0].tenths, 80);
});

test('the weekly look back needs five logged days and is at most weekly', () => {
  const a = unit('a');
  const recent = [10, 9, 8, 7, 6].map((d) => read(a, 30, day(d, 10)));
  const latest = new Map([['a', recent[0]]]);
  const plan = planNudges(input({ units: [a], latest, recent }));
  assert.equal(plan[0].trigger, 'week');
  assert.equal(plan[0].readings, 5);
  const again = planNudges(input({ units: [a], latest, recent, history: [{ fireAt: day(8, 10), trigger: 'week', line: 1 }] }));
  assert.ok(again.every((p) => p.trigger !== 'week'));
  assert.ok(planNudges(input({ units: [a], latest, recent: recent.slice(0, 4) })).every((p) => p.trigger !== 'week'));
});

test('three ignored in a row stop everything until the next reading', () => {
  const a = unit('a');
  const last = read(a, 30, day(1, 10));
  const history = [3, 6, 9].map((d, i) => ({ fireAt: day(d, 10), trigger: 'quiet', line: i + 1 }));
  assert.deepEqual(planNudges(input({ units: [a], latest: new Map([['a', last]]), recent: [last], history })), []);
  const fresh = read(a, 30, day(10, 10));
  const plan = planNudges(input({ units: [a], latest: new Map([['a', fresh]]), recent: [fresh, last], history }));
  assert.equal(plan[0].trigger, 'quiet');
  assert.equal(plan[0].line, 4, 'the next unused line');
});

test('follow-ups stay between 08:00 and 21:00 and lines rotate', () => {
  const a = unit('a');
  const late = read(a, 30, day(10, 2));
  const plan = planNudges(input({ units: [a], latest: new Map([['a', late]]), recent: [late], now: day(10, 3) }));
  assert.ok(plan.every((p) => { const h = new Date(p.fireAt).getHours(); return h >= 8 && h <= 21; }));
  assert.deepEqual(plan.map((p) => p.line), [1, 2, 3]);
  assert.equal(usualMinute([]), 600);
});

test('history keeps what fired and drops a plan that was replaced', () => {
  const kept = mergeHistory([{ fireAt: NOW - 1, trigger: 'week', line: 2 }, { fireAt: NOW + 5, trigger: 'quiet', line: 1 }], [], NOW);
  assert.deepEqual(kept, [{ fireAt: NOW - 1, trigger: 'week', line: 2 }]);
  assert.deepEqual(parseHistory(JSON.stringify(kept)), kept);
  assert.deepEqual(parseHistory('[{"fireAt":1,"trigger":"spam","line":1},{"fireAt":1,"trigger":"week","line":9},null]'), []);
  assert.deepEqual(parseHistory('nope'), []);
});

test('every trigger has a title and six different English lines', () => {
  for (const trigger of NUDGE_TRIGGERS) {
    const { title, lines } = NUDGE_KEYS[trigger];
    assert.ok(en[title]);
    assert.equal(lines.length, NUDGE_LINES);
    assert.equal(new Set(lines.map((k) => en[k])).size, NUDGE_LINES);
  }
});
