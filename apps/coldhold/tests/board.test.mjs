import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bandScale, boardStatus, buildBoard, countStatuses, dueAt, groupByKind, markerFraction,
} from '../src/domain/board.ts';
import { dayChecklist, makeItem, makeTick, progressText } from '../src/domain/checklist.ts';
import { dayEndMs, dayStartMs, dateKey, addDays, daysBetween, assertDateKey, formatClock, MS_PER_HOUR } from '../src/domain/dates.ts';
import { buildReading } from '../src/domain/readings.ts';
import { makeUnit } from '../src/domain/units.ts';

const NOW = new Date(2026, 11, 5, 12, 0).getTime();
const unit = (id, name, kind, min, max, hours = 4) => makeUnit({ id, name, kind, minTenths: min, maxTenths: max, intervalHours: hours });
const read = (u, tenths, at, extra = {}) => buildReading({ id: `r-${u.id}-${at}`, unit: u, tenths, initials: 'JD', now: at, ...extra });

test('due time is the last reading plus the interval, and the boundary counts as due', () => {
  const u = unit('a', 'Cooler', 'cold', null, 50, 4);
  const last = read(u, 40, NOW - 4 * MS_PER_HOUR);
  assert.equal(dueAt(u, last), NOW);
  assert.equal(boardStatus(u, last, NOW), 'due');
  assert.equal(boardStatus(u, last, NOW - 1), 'ok');
  assert.equal(boardStatus(u, read(u, 40, NOW - 4 * MS_PER_HOUR + 1), NOW), 'ok');
});

test('board statuses: never read is due, out of range wins over due, no limits cannot be due', () => {
  const cold = unit('a', 'Cooler', 'cold', null, 50);
  const blank = unit('b', 'Freezer', 'cold', null, null);
  assert.equal(boardStatus(cold, null, NOW), 'due');
  assert.equal(boardStatus(blank, null, NOW), 'noLimits');
  const out = read(cold, 60, NOW - 10 * MS_PER_HOUR, { action: 'Discarded food' });
  assert.equal(boardStatus(cold, out, NOW), 'out');
  assert.equal(boardStatus(cold, read(cold, 50, NOW - 60_000), NOW), 'ok');
});

test('a recheck in range returns the unit to OK', () => {
  const cold = unit('a', 'Cooler', 'cold', null, 50);
  const out = read(cold, 60, NOW - 40 * 60_000, { action: 'Called for service' });
  const recheck = read(cold, 45, NOW - 5 * 60_000, { recheckOf: out.id });
  assert.equal(boardStatus(cold, out, NOW), 'out');
  assert.equal(boardStatus(cold, recheck, NOW), 'ok');
});

test('board sorts out, then due, then needs limits, then OK; Cold before Hot; then by name', () => {
  const a = unit('a', 'A cooler', 'cold', null, 50);
  const b = unit('b', 'B hot', 'hot', 570, null);
  const c = unit('c', 'C cooler', 'cold', null, 50);
  const d = unit('d', 'D freezer', 'cold', null, null);
  const e = unit('e', 'E cooler', 'cold', null, 50);
  const latest = new Map([
    [a.id, read(a, 40, NOW - 60_000)],
    [c.id, read(c, 60, NOW - 60_000, { action: 'Discarded food' })],
    [b.id, read(b, 600, NOW - 5 * MS_PER_HOUR)],
  ]);
  const rows = buildBoard([a, b, c, d, e], latest, NOW);
  assert.deepEqual(rows.map((r) => r.unit.id), ['c', 'e', 'b', 'd', 'a']);
  assert.deepEqual(rows.map((r) => r.status), ['out', 'due', 'due', 'noLimits', 'ok']);
  assert.deepEqual(countStatuses(rows), { out: 1, due: 2, noLimits: 1, ok: 1 });
  const groups = groupByKind(rows);
  assert.deepEqual(groups.cold.map((r) => r.unit.id), ['c', 'e', 'd', 'a']);
  assert.deepEqual(groups.hot.map((r) => r.unit.id), ['b']);
  assert.equal(rows[0].dueAt, NOW - 60_000 + 4 * MS_PER_HOUR);
  assert.equal(rows[3].dueAt, null);
});

test('band scale places the allowed band and clamps markers', () => {
  const max = bandScale({ minTenths: null, maxTenths: 50 });
  assert.deepEqual(max, { lo: -100, hi: 100, startFrac: 0, endFrac: 0.75 });
  assert.equal(markerFraction(max, 50), 0.75);
  assert.equal(markerFraction(max, 400), 1);
  assert.equal(markerFraction(max, -400), 0);
  const min = bandScale({ minTenths: 570, maxTenths: null });
  assert.deepEqual(min, { lo: 520, hi: 720, startFrac: 0.25, endFrac: 1 });
  const both = bandScale({ minTenths: 20, maxTenths: 50 });
  assert.equal(both.lo, 0);
  assert.equal(both.hi, 70);
  assert.equal(both.startFrac, 20 / 70);
  assert.equal(both.endFrac, 50 / 70);
  assert.equal(bandScale({ minTenths: null, maxTenths: null }), null);
});

test('checklist resets by local date and counts progress per phase', () => {
  const items = [
    makeItem({ id: 'i1', name: 'Walk through every unit', phase: 'opening' }),
    makeItem({ id: 'i2', name: 'Thermometer working', phase: 'opening' }),
    makeItem({ id: 'i3', name: 'Units latched', phase: 'closing' }),
  ];
  const tick = (id, itemId, date) => makeTick({ id, itemId, date, doneAt: NOW, initials: 'jd' });
  const ticks = [tick('t1', 'i1', '2026-12-05'), tick('t2', 'i2', '2026-12-04'), tick('t3', 'i3', '2026-12-05')];
  const today = dayChecklist(items, ticks, '2026-12-05');
  assert.equal(today[0].phase, 'opening');
  assert.equal(today[0].done, 1);
  assert.equal(progressText(today[0]), '1 of 2 done');
  assert.equal(today[1].done, 1);
  assert.equal(dayChecklist(items, ticks, '2026-12-06')[0].done, 0);
  assert.equal(dayChecklist(items, ticks, '2026-12-04')[0].done, 1);
  assert.equal(today[0].rows[1].tick, null);
  assert.equal(makeTick({ id: 't', itemId: 'i1', date: '2026-12-05', doneAt: NOW, initials: 'jd' }).initials, 'JD');
  assert.throws(() => makeTick({ id: 't', itemId: 'i1', date: '2026-02-30', doneAt: NOW, initials: 'JD' }), RangeError);
  assert.throws(() => makeTick({ id: 't', itemId: 'i1', date: '2026-12-05', doneAt: NOW, initials: '' }), RangeError);
  assert.throws(() => makeItem({ id: 'x', name: ' ', phase: 'opening' }), RangeError);
  assert.throws(() => makeItem({ id: 'x', name: 'Ok', phase: 'noon' }), RangeError);
});

test('date helpers are calendar-exact', () => {
  assert.throws(() => assertDateKey('2027-02-29'), RangeError);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(daysBetween('2026-12-01', '2026-12-05'), 4);
  assert.equal(dateKey(new Date(dayStartMs('2026-12-05'))), '2026-12-05');
  assert.equal(dateKey(new Date(dayEndMs('2026-12-05') - 1)), '2026-12-05');
  assert.equal(dateKey(new Date(dayEndMs('2026-12-05'))), '2026-12-06');
  assert.equal(formatClock(new Date(2026, 11, 5, 8, 5).getTime()), '08:05');
});
