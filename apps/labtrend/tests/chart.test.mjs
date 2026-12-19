import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, hba1c, ldl, res } from './fixtures.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('date helpers: months clamp the day and day numbers are exact', () => {
  assert.equal(d.addMonths('2026-03-31', -1), '2026-02-28');
  assert.equal(d.addMonths('2024-03-31', -1), '2024-02-29');
  assert.equal(d.addMonths('2026-01-15', -3), '2025-10-15');
  assert.equal(d.addMonths('2026-12-05', 1), '2027-01-05');
  assert.equal(d.dayNumber('1970-01-02'), 1);
  assert.equal(d.dayNumber('2026-12-05') - d.dayNumber('2026-09-05'), 91);
  assert.throws(() => d.assertDateKey('2026-02-30'), RangeError);
});

test('window starts: 3 months, 1 year, and all from the first result', () => {
  assert.equal(d.windowStart('3m', TODAY, null), '2026-09-05');
  assert.equal(d.windowStart('1y', TODAY, null), '2025-12-05');
  assert.equal(d.windowStart('all', TODAY, '2024-01-10'), '2024-01-10');
  assert.equal(d.windowStart('all', TODAY, null), TODAY);
  assert.equal(d.windowStart('all', TODAY, '2027-01-01'), TODAY);
});

test('value axis leaves room and never goes below zero', () => {
  assert.deepEqual(d.valueAxis(50, 60), { axisMin: 48, axisMax: 62, ticks: [48, 55, 62] });
  assert.deepEqual(d.valueAxis(57, 57), { axisMin: 51, axisMax: 63, ticks: [51, 57, 63] });
  assert.deepEqual(d.valueAxis(3, 4), { axisMin: 2, axisMax: 5, ticks: [2, 4, 5] });
  assert.equal(d.valueAxis(0, 10).axisMin, 0);
});

const input = (results, over = {}) => ({ test: hba1c, results, events: [], span: '3m', today: TODAY, ...over });

test('chart places points by date and value as fractions', () => {
  const m = d.buildChart(input([res('a', 't1', '2026-10-20', 50), res('b', 't1', '2026-12-05', 60)]));
  assert.equal(m.start, '2026-09-05');
  assert.equal(m.end, TODAY);
  near(m.points[0].x, 45 / 91);
  near(m.points[1].x, 1);
  near(m.points[0].y, 2 / 14);
  near(m.points[1].y, 12 / 14);
  assert.deepEqual(m.segments, [[0, 1]]);
  assert.deepEqual(m.breaks, []);
});

test('chart leaves out results outside the span', () => {
  const m = d.buildChart(input([res('old', 't1', '2026-01-01', 70), res('in', 't1', '2026-11-01', 55)]));
  assert.deepEqual(m.points.map((p) => p.id), ['in']);
  const all = d.buildChart(input([res('old', 't1', '2026-01-01', 70), res('in', 't1', '2026-11-01', 55)], { span: 'all' }));
  assert.deepEqual(all.points.map((p) => p.id), ['old', 'in']);
  assert.equal(all.start, '2026-01-01');
});

test('a single result is centred when the window has no width, with no segments', () => {
  const m = d.buildChart(input([res('a', 't1', TODAY, 55)], { span: 'all' }));
  assert.equal(m.points[0].x, 0.5);
  assert.deepEqual(m.segments, []);
});

test('an empty chart has no points, no band and no crash', () => {
  const m = d.buildChart(input([]));
  assert.deepEqual(m.points, []);
  assert.equal(m.band, null);
});

test('the range band is clipped to the axis, or absent when outside it', () => {
  const two = [res('a', 't1', '2026-10-20', 50), res('b', 't1', '2026-12-05', 60)];
  const clipped = d.buildChart(input(two));
  near(clipped.band.from, 0);
  near(clipped.band.to, 9 / 14);
  assert.equal(d.buildChart(input(two, { test: { ...hba1c, low: 70, high: 80 } })).band, null);
  const highOnly = d.buildChart(input(two, { test: { ...hba1c, low: null, high: 55 } }));
  near(highOnly.band.from, 0);
  near(highOnly.band.to, 7 / 14);
  assert.equal(d.buildChart(input(two, { test: ldl })).band, null);
});

test('a unit change breaks the line and records the break', () => {
  const m = d.buildChart(input([
    res('a', 't1', '2026-10-01', 57), res('b', 't1', '2026-10-20', 54), res('c', 't1', '2026-11-20', 31, { unit: 'mmol/mol' }),
    res('e', 't1', '2026-12-01', 30, { unit: 'mmol/mol' }),
  ]));
  assert.deepEqual(m.segments, [[0, 1], [2, 3]]);
  assert.equal(m.breaks.length, 1);
  assert.deepEqual([m.breaks[0].from, m.breaks[0].to], ['%', 'mmol/mol']);
  assert.deepEqual(m.points.map((p) => p.group), [0, 0, 1, 1]);
  assert.equal(m.points[2].band, 'noRange');
});

test('medication markers inside the window sit on the same time axis', () => {
  const events = d.medicationEvents([{
    id: 'm1', personId: 'p1', name: 'Metformin', doseUnit: 'mg', schedule: '', startDate: '2026-01-05', endDate: '2026-12-05',
    doses: [{ id: 'd1', date: '2026-01-05', mantissa: 500, decimals: 0 }, { id: 'd2', date: '2026-10-20', mantissa: 1000, decimals: 0 }],
  }]);
  const m = d.buildChart(input([res('a', 't1', '2026-10-20', 50)], { events }));
  assert.deepEqual(m.markers.map((x) => x.kind), ['dose', 'stop']);
  near(m.markers[0].x, 45 / 91);
  near(m.markers[1].x, 1);
});

test('value axis ticks are unique', () => {
  assert.deepEqual(d.valueAxis(0, 0).ticks, [0, 1]);
  const t = d.valueAxis(0, 0).ticks;
  assert.equal(new Set(t).size, t.length);
});

test('previous point: the earlier result in the same unit group, else null', () => {
  const pt = (id, group) => ({ id, date: '2026-01-01', x: 0, y: 0, mantissa: 1, unit: '%', band: 'NO_RANGE', group });
  const model = { points: [pt('a', 0), pt('b', 0), pt('c', 1), pt('d', 1)] };
  assert.equal(d.previousPointId(model, 'b'), 'a');
  assert.equal(d.previousPointId(model, 'd'), 'c');
  assert.equal(d.previousPointId(model, 'a'), null, 'first result has nothing before it');
  assert.equal(d.previousPointId(model, 'c'), null, 'a unit change starts a new comparison');
  assert.equal(d.previousPointId(model, null), null);
  assert.equal(d.previousPointId(model, 'zz'), null);
});
