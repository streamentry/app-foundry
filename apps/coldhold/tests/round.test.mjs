import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildBoard } from '../src/domain/board.ts';
import { MS_PER_HOUR } from '../src/domain/dates.ts';
import { groupByDay, recheckIndex } from '../src/domain/log.ts';
import { logRows } from '../src/domain/logRows.ts';
import { startText } from '../src/domain/prefill.ts';
import { FIRST_COUNTS, freeName, MAX_PER_PRESET, PRESETS, presetOf, setupUnits } from '../src/domain/presets.ts';
import { buildReading } from '../src/domain/readings.ts';
import { reminderTarget } from '../src/domain/reminderTarget.ts';
import { decodeQueue, encodeQueue, fullRound, nextCheck, roundQueue } from '../src/domain/round.ts';
import { chartModel, drift, trendStats } from '../src/domain/trend.ts';
import { makeUnit } from '../src/domain/units.ts';

const NOW = new Date(2026, 11, 5, 12, 0).getTime();
const unit = (id, min, max, kind = 'cold', hours = 4) => makeUnit({ id, name: id, kind, minTenths: min, maxTenths: max, intervalHours: hours });
let n = 0;
const read = (u, tenths, hoursAgo, extra = {}) => buildReading({ id: `r${++n}`, unit: u, tenths, initials: 'JD', now: NOW - hoursAgo * MS_PER_HOUR, ...extra });

test('a round starts with open rechecks, then due units, and leaves out units without limits', () => {
  const [ok, due, out, blank] = [unit('a', null, 50), unit('b', null, 50), unit('c', null, 50), unit('d', null, null)];
  const latest = new Map([['a', read(ok, 30, 1)], ['b', read(due, 30, 9)], ['c', read(out, 80, 1, { action: 'Other' })]]);
  const board = buildBoard([ok, due, out, blank], latest, NOW);
  assert.deepEqual(roundQueue(board), ['c', 'b']);
  assert.deepEqual(fullRound(board), ['c', 'b', 'a']);
  assert.equal(nextCheck(board).unit.id, 'a');
  assert.equal(nextCheck([]), null);
  const known = new Set(['a', 'b', 'c']);
  assert.deepEqual(decodeQueue(encodeQueue(['c', 'b']), known), ['c', 'b']);
  assert.deepEqual(decodeQueue('c,,c,gone,b', known), ['c', 'b']);
  assert.deepEqual(decodeQueue(undefined, known), []);
});

test('the keypad starts with a minus only when the upper limit is below zero in the reader’s scale', () => {
  assert.equal(startText(unit('f', null, -180), 'C'), '-');
  assert.equal(startText(unit('f', null, -180), 'F'), '-', '-18 °C is -0.4 °F');
  assert.equal(startText(unit('f', null, -150), 'F'), '', '-15 °C is 5 °F');
  assert.equal(startText(unit('c', null, 50), 'C'), '');
  assert.equal(startText(unit('h', 570, null, 'hot'), 'C'), '');
});

test('first setup makes numbered units with the reference limits it showed', () => {
  const units = setupUnits(FIRST_COUNTS, 'C', (p) => p, () => `u${++n}`);
  assert.deepEqual(units.map((u) => u.name), ['fridge 1', 'fridge 2', 'freezer']);
  assert.deepEqual(units.map(presetOf), ['fridge', 'fridge', 'freezer']);
  assert.ok(units.every((u) => u.maxTenths !== null || u.minTenths !== null));
  assert.equal(setupUnits({ fridge: 0, freezer: 0, hot: 1 }, 'F', (p) => p, () => 'x')[0].name, 'hot');
  assert.equal(setupUnits({ fridge: 99, freezer: -3, hot: 0 }, 'C', (p) => p, () => `u${++n}`).length, MAX_PER_PRESET);
  assert.equal(PRESETS.length, 3);
});

test('a unit without a name takes the next name of its type', () => {
  assert.equal(freeName('Fridge', []), 'Fridge');
  assert.equal(freeName('Fridge', ['fridge ', 'Fridge 2']), 'Fridge 3');
  assert.equal(freeName('Fridge', ['Fridge 1', 'Fridge 2']), 'Fridge 3');
  assert.equal(freeName('Fridge', ['Fridge door', 'Freezer 4']), 'Fridge');
});

test('trend figures and chart positions', () => {
  const u = unit('a', 10, 50);
  const list = [read(u, 60, 1, { action: 'Other' }), read(u, 40, 5), read(u, 25, 20)];
  assert.deepEqual(trendStats(list), { count: 3, low: 25, high: 60, mean: 41.7, outCount: 1 });
  assert.equal(trendStats([]), null);
  const model = chartModel(u, list, NOW - 24 * MS_PER_HOUR, NOW);
  assert.deepEqual(model.points.map((p) => p.out), [false, false, true]);
  assert.ok(model.points.every((p) => p.x >= 0 && p.x <= 1 && p.y > 0 && p.y < 1));
  assert.ok(model.points[0].x < model.points[2].x && model.points[2].y < model.bandTop, 'the warm reading sits above the band');
  assert.ok(model.bandTop < model.bandBottom);
  assert.equal(chartModel(u, list, NOW - MS_PER_HOUR / 2, NOW), null, 'nothing in the window');
  const open = chartModel(unit('b', null, 50), [read(unit('b', null, 50), 20, 1)], NOW - 24 * MS_PER_HOUR, NOW);
  assert.equal(open.bandBottom, 1, 'an open side reaches the edge');
});

test('drift needs five in-range readings that creep to within 1.5 °C of the limit', () => {
  const u = unit('a', null, 50);
  const series = (...tenths) => tenths.map((v, i) => read(u, v, i * 4, v > 50 ? { action: 'Other' } : {}));
  assert.equal(drift(u, series(44, 40, 38, 36, 32)), 12);
  assert.equal(drift(u, series(44, 40, 38, 36)), null, 'four readings');
  assert.equal(drift(u, series(38, 41, 38, 36, 27)), null, 'the newest is not the closest');
  assert.equal(drift(u, series(30, 26, 24, 20, 15)), null, 'far from the limit');
  assert.equal(drift(u, series(44, 60, 38, 36, 32)), null, 'one was out of range');
  const hot = unit('h', 570, null, 'hot');
  assert.equal(drift(hot, [580, 590, 600, 605, 610].map((v, i) => read(hot, v, i))), 30);
});

test('log rows: filters keep only matching readings and drop empty days', () => {
  const u = unit('a', null, 50);
  const bad = read(u, 80, 6, { action: 'Other' });
  const fixed = read(u, 30, 5, { recheckOf: bad.id });
  const open = read(u, 70, 1, { action: 'Other' });
  const old = read(u, 20, 40);
  const all = [bad, fixed, open, old];
  const rows = (filter) => logRows(groupByDay(all, []), filter, recheckIndex(all));
  assert.deepEqual(rows('all').map((r) => r.type), ['day', 'reading', 'reading', 'reading', 'day', 'reading']);
  assert.deepEqual(rows('out').filter((r) => r.type === 'reading').map((r) => r.reading.id), [open.id, bad.id]);
  assert.deepEqual(rows('open').filter((r) => r.type === 'reading').map((r) => r.reading.id), [open.id]);
  const [first, , last] = rows('all').filter((r) => r.type === 'reading');
  assert.ok(first.first && !first.last && last.last);
});

test('a tapped reminder opens the screen its words are about', () => {
  assert.deepEqual(reminderTarget({ kind: 'recheck', unitId: 'a' }), { pathname: '/record', params: { unitId: 'a' } });
  assert.equal(reminderTarget({ kind: 'recheck' }), null, 'a 1.0 reminder without a unit opens the board');
  assert.deepEqual(reminderTarget({ kind: 'check', round: 'a,b' }), { pathname: '/record', params: { round: 'a,b' } });
  assert.deepEqual(reminderTarget({ kind: 'nudge', trigger: 'recheck', unitId: 'a' }), { pathname: '/record', params: { unitId: 'a' } });
  assert.deepEqual(reminderTarget({ kind: 'nudge', trigger: 'drift', unitId: 'a' }), { pathname: '/history', params: { unitId: 'a' } });
  assert.equal(reminderTarget({ kind: 'nudge', trigger: 'week', unitId: null }), '/log');
  assert.equal(reminderTarget({ kind: 'nudge', trigger: 'quiet', unitId: 'a' }), null);
  assert.equal(reminderTarget({}), null);
});
