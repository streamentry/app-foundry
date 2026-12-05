import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, assertDateKey, daysBetween, newId } from '../src/domain/dates.ts';
import {
  aboveGoalFormula, closeJob, describeDay, describeEquipment, describePoint, describeProgress, equipmentDays, equipmentFormula,
  equipmentTotals, orderedPoints, pointStatus, readingDays, recordReading, reopenJob, sparkline, summarizeJob, summarizeJobs,
  summarizePoint, trendOf,
} from '../src/domain/drying.ts';
import {
  cleanText, formatTenths, makeEquipment, makeJob, makePoint, makeReading, makeRoom, nextPosition, parseTenths,
} from '../src/domain/model.ts';

const TODAY = '2026-12-05';
const NOW = '2026-12-05T10:00:00.000Z';

const job = makeJob({
  id: 'j1', name: 'Smith kitchen', address: '12 Elm St', lossDate: '2026-12-01', categoryLabel: 'Clean water',
  classLabel: 'Class 2', notes: '', closedOn: null, closedEarly: false,
});
const room = makeRoom({ id: 'r1', jobId: 'j1', name: 'Kitchen', position: 0 });
const room2 = makeRoom({ id: 'r2', jobId: 'j1', name: 'Hall', position: 1 });
const point = (id, roomId, goal, position = 0, extra = {}) => makePoint({
  id, jobId: 'j1', roomId, material: 'Drywall', location: 'North wall', mode: '%MC', goalTenths: goal, position, ...extra,
});
const reading = (id, pointId, date, tenths, extra = {}) => makeReading({
  id, jobId: 'j1', pointId, date, tenths, recordedAt: `${date}T09:00:00.000Z`, editedAt: null, originalTenths: null, ...extra,
});
const equip = (id, placedOn, removedOn, extra = {}) => makeEquipment({
  id, jobId: 'j1', roomId: 'r1', kind: 'dehumidifier', label: 'D-1', placedOn, removedOn, ...extra,
});

const p1 = point('p1', 'r1', 120);
const series = [
  reading('a1', 'p1', '2026-12-02', 310),
  reading('a2', 'p1', '2026-12-03', 240),
  reading('a3', 'p1', '2026-12-04', 180),
  reading('a4', 'p1', '2026-12-05', 130),
];

test('date helpers are strict and DST-safe', () => {
  assert.equal(assertDateKey('2028-02-29'), '2028-02-29');
  assert.throws(() => assertDateKey('2027-02-29'), RangeError);
  assert.throws(() => assertDateKey('2026-1-01'), RangeError);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-12-05', '2026-12-01'), -4);
  assert.match(newId('rd', 1000, () => 0.5), /^rd_[a-z0-9]+$/);
});

test('tenths parsing is strict and exact', () => {
  assert.equal(parseTenths(''), null);
  assert.equal(parseTenths(' 12.5 '), 125);
  assert.equal(parseTenths('12'), 120);
  assert.equal(parseTenths('0.1'), 1);
  assert.equal(parseTenths('9999.9'), 99_999);
  assert.equal(parseTenths('12,5'), 125);
  for (const bad of ['12.55', '-1', '1e2', '10000', 'abc', '.5', '1.']) assert.throws(() => parseTenths(bad), RangeError, bad);
  assert.equal(formatTenths(125), '12.5');
  assert.equal(formatTenths(5), '0.5');
  assert.equal(formatTenths(1200), '120.0');
});

test('validators trim, bound and reject bad records', () => {
  assert.equal(cleanText('  hi\u0000 ', 10, 'x'), 'hi');
  assert.throws(() => cleanText('', 10, 'Name', true), /required/);
  assert.throws(() => cleanText('a'.repeat(11), 10, 'x'), RangeError);
  assert.throws(() => makeJob({ ...job, name: ' ' }), RangeError);
  assert.throws(() => makeJob({ ...job, closedOn: '2026-11-30', closedEarly: false }), /before the loss date/);
  assert.throws(() => makeJob({ ...job, lossDate: '2026-02-30' }), RangeError);
  assert.throws(() => makePoint({ ...p1, goalTenths: -1 }), RangeError);
  assert.throws(() => makePoint({ ...p1, goalTenths: 1.5 }), RangeError);
  assert.throws(() => makePoint({ ...p1, id: 'bad id!' }), RangeError);
  assert.throws(() => makePoint({ ...p1, mode: '' }), RangeError);
  assert.throws(() => makeReading({ ...series[0], tenths: 100_000 }), RangeError);
  assert.throws(() => makeReading({ ...series[0], editedAt: NOW }), /original value/);
  assert.throws(() => makeEquipment({ ...equip('e', '2026-12-03', null), kind: 'laser' }), RangeError);
  assert.throws(() => equip('e', '2026-12-03', '2026-12-02'), /before it was placed/);
  assert.equal(makeJob({ ...job, closedOn: null, closedEarly: true }).closedEarly, false);
  assert.equal(nextPosition([]), 0);
  assert.equal(nextPosition([{ position: 0 }, { position: 4 }]), 5);
});

test('point status: at goal, drying, not read today, no goal', () => {
  const at = (r, goal = 120) => pointStatus(point('x', 'r1', goal), r, TODAY);
  assert.equal(at(reading('r', 'x', TODAY, 120)), 'atGoal');
  assert.equal(at(reading('r', 'x', TODAY, 119)), 'atGoal');
  assert.equal(at(reading('r', 'x', '2026-12-03', 100)), 'atGoal');
  assert.equal(at(reading('r', 'x', TODAY, 121)), 'drying');
  assert.equal(at(reading('r', 'x', '2026-12-04', 121)), 'notRead');
  assert.equal(at(null), 'notRead');
  assert.equal(at(reading('r', 'x', TODAY, 50), null), 'noGoal');
});

test('point summary, trend and formula text use exact numbers', () => {
  const s = summarizePoint(p1, series, TODAY);
  assert.equal(s.latest.tenths, 130);
  assert.equal(s.status, 'drying');
  assert.equal(s.trend, 'falling');
  assert.equal(s.aboveGoalTenths, 10);
  assert.equal(aboveGoalFormula(s), 'latest − goal = 13.0 − 12.0 = 1.0 %MC above goal');
  assert.match(describePoint(s), /Latest 13\.0 %MC on 2026-12-05, goal 12\.0\. DRYING\. Trend falling/);
  assert.equal(trendOf([series[3], series[2]]), 'falling');
  assert.equal(trendOf([reading('x', 'p1', '2026-12-04', 100), reading('y', 'p1', '2026-12-05', 150)]), 'rising');
  assert.equal(trendOf([reading('x', 'p1', '2026-12-04', 100), reading('y', 'p1', '2026-12-05', 100)]), 'flat');
  assert.equal(trendOf([series[0]]), 'none');
  const dry = summarizePoint(p1, [reading('z', 'p1', TODAY, 110)], TODAY);
  assert.equal(dry.aboveGoalTenths, 0);
  assert.match(aboveGoalFormula(dry), /at or below the goal of 12\.0 %MC/);
  assert.equal(aboveGoalFormula(summarizePoint(p1, [], TODAY)), null);
});

test('sparkline scales to the larger of goal and highest reading', () => {
  const s = sparkline(series, 120);
  assert.deepEqual(s.bars, [1, 240 / 310, 180 / 310, 130 / 310]);
  assert.equal(s.goal, 120 / 310);
  const low = sparkline([reading('l', 'p1', TODAY, 50)], 120);
  assert.deepEqual(low.bars, [50 / 120]);
  assert.equal(low.goal, 1);
  assert.equal(sparkline([], null).goal, null);
  const many = Array.from({ length: 14 }, (_, i) => reading(`m${i}`, 'p1', addDays('2026-11-20', i), 100 + i));
  assert.equal(sparkline(many, null).bars.length, 10);
  assert.equal(sparkline(many, null, 4).bars.length, 4);
});

test('equipment days are inclusive and never negative', () => {
  assert.equal(equipmentDays(equip('e1', '2026-12-01', '2026-12-04'), TODAY), 4);
  assert.equal(equipmentDays(equip('e2', '2026-12-03', null), TODAY), 3);
  assert.equal(equipmentDays(equip('e3', '2026-12-05', '2026-12-05'), TODAY), 1);
  assert.equal(equipmentDays(equip('e4', '2026-12-09', null), TODAY), 0);
  assert.equal(equipmentFormula(equip('e1', '2026-12-01', '2026-12-04'), TODAY), '(removed 2026-12-04 − placed 2026-12-01) + 1 = 3 + 1 = 4 days');
  assert.equal(equipmentFormula(equip('e2', '2026-12-03', null), TODAY), '(today 2026-12-05 − placed 2026-12-03) + 1 = 2 + 1 = 3 days');
  assert.match(equipmentFormula(equip('e4', '2026-12-09', null), TODAY), /0 days so far/);
  const totals = equipmentTotals([equip('e1', '2026-12-01', '2026-12-04'), equip('e2', '2026-12-03', null), equip('e5', '2026-12-02', null, { kind: 'airMover' })], TODAY);
  assert.deepEqual(totals, [{ kind: 'dehumidifier', units: 2, days: 7 }, { kind: 'airMover', units: 1, days: 4 }]);
  assert.match(describeEquipment(equip('e2', '2026-12-03', null), TODAY, 'Kitchen'), /Dehumidifier D-1 in Kitchen, placed 2026-12-03, still on site, 3 days\./);
});

test('job summary counts points, days and equipment', () => {
  const points = [p1, point('p2', 'r1', 120, 1), point('p3', 'r2', 120, 0), point('p4', 'r2', null, 1)];
  const readings = [...series, reading('b1', 'p2', TODAY, 115), reading('b2', 'p3', '2026-12-04', 500)];
  const s = summarizeJob(job, [room2, room], points, readings, [equip('e1', '2026-12-01', null)], TODAY);
  assert.deepEqual(s.rooms.map((r) => r.room.id), ['r1', 'r2']);
  assert.equal(s.pointCount, 4);
  assert.equal(s.atGoal, 1);
  assert.equal(s.notReadToday, 1);
  assert.equal(s.aboveGoal, 3);
  assert.equal(s.daysSinceLoss, 4);
  assert.equal(s.dryingDay, 4);
  assert.equal(s.equipmentOnSite, 1);
  assert.equal(describeProgress(s), '1 of 4 points at goal');
  assert.equal(describeDay(s), 'Loss 4 days ago. Drying day 4');
  assert.deepEqual(orderedPoints(s).map((p) => p.id), ['p1', 'p2', 'p3', 'p4']);
  const empty = summarizeJob(job, [], [], [], [], TODAY);
  assert.equal(describeProgress(empty), 'No moisture points yet');
  assert.equal(empty.dryingDay, null);
  assert.equal(describeDay(empty), 'Loss 4 days ago. Drying not started');
  assert.equal(describeDay(summarizeJob({ ...job, lossDate: TODAY }, [], [], [], [], TODAY)), 'Loss today. Drying not started');
  assert.equal(describeProgress(summarizeJob(job, [room], [p1], [reading('q', 'p1', TODAY, 100)], [], TODAY)), '1 of 1 point at goal');
});

test('jobs sort active-above-goal first, then closed newest first', () => {
  const mk = (id, lossDate, closedOn = null) => makeJob({ ...job, id, lossDate, closedOn, closedEarly: false });
  const jobs = [mk('old', '2026-11-01', '2026-11-10'), mk('dry', '2026-12-03'), mk('wet', '2026-12-02'), mk('newer', '2026-11-05', '2026-11-20')];
  const pt = (id, jobId) => makePoint({ ...p1, id, jobId, roomId: `room-${jobId}` });
  const rooms = ['dry', 'wet'].map((id) => makeRoom({ id: `room-${id}`, jobId: id, name: 'A', position: 0 }));
  const points = [pt('pd', 'dry'), pt('pw', 'wet')];
  const readings = [reading('x1', 'pd', TODAY, 100, { jobId: 'dry' }), reading('x2', 'pw', TODAY, 300, { jobId: 'wet' })];
  const order = summarizeJobs(jobs, rooms, points, readings, [], TODAY).map((s) => s.job.id);
  assert.deepEqual(order, ['wet', 'dry', 'newer', 'old']);
});

test('recording a reading creates, keeps, or timestamps an edit', () => {
  const input = { jobId: 'j1', pointId: 'p1', date: TODAY, tenths: 125 };
  const created = recordReading([], input, TODAY, NOW, 'n1');
  assert.deepEqual([created.id, created.tenths, created.editedAt, created.originalTenths, created.recordedAt], ['n1', 125, null, null, NOW]);
  assert.equal(recordReading([created], input, TODAY, NOW, 'n2'), created);
  const later = '2026-12-05T15:00:00.000Z';
  const edited = recordReading([created], { ...input, tenths: 118 }, TODAY, later, 'n3');
  assert.deepEqual([edited.id, edited.tenths, edited.editedAt, edited.originalTenths], ['n1', 118, later, 125]);
  const again = recordReading([edited], { ...input, tenths: 110 }, TODAY, later, 'n4');
  assert.equal(again.originalTenths, 125);
  assert.throws(() => recordReading([], { ...input, date: '2026-12-06' }, TODAY, NOW, 'n5'), /future/);
  assert.throws(() => recordReading([], { ...input, tenths: -5 }, TODAY, NOW, 'n6'), RangeError);
  assert.equal(recordReading([created], { ...input, date: '2026-12-04' }, TODAY, NOW, 'n7').id, 'n7');
});

test('closing a job needs every point at goal or an explicit early close', () => {
  const wet = summarizeJob(job, [room], [p1], series, [], TODAY);
  assert.throws(() => closeJob(wet, TODAY, false), /not at goal/);
  const early = closeJob(wet, TODAY, true);
  assert.deepEqual([early.closedOn, early.closedEarly], [TODAY, true]);
  const dryReadings = [reading('d', 'p1', TODAY, 100)];
  const done = summarizeJob(job, [room], [p1], dryReadings, [], TODAY);
  const clean = closeJob(done, TODAY, false);
  assert.deepEqual([clean.closedOn, clean.closedEarly], [TODAY, false]);
  assert.throws(() => closeJob(summarizeJob(clean, [room], [p1], dryReadings, [], TODAY), TODAY, true), /already closed/);
  assert.throws(() => closeJob(done, '2026-11-30', false), /before the loss date/);
  const reopened = reopenJob(early);
  assert.deepEqual([reopened.closedOn, reopened.closedEarly], [null, false]);
  assert.equal(summarizeJob(early, [room], [p1], series, [], '2026-12-20').daysSinceLoss, 4);
});

test('reading days number from the first reading date', () => {
  const days = readingDays([...series, reading('o', 'p9', '2026-12-04', 100)], 'j1');
  assert.deepEqual(days, [
    { date: '2026-12-02', day: 1 }, { date: '2026-12-03', day: 2 }, { date: '2026-12-04', day: 3 }, { date: '2026-12-05', day: 4 },
  ]);
  assert.deepEqual(readingDays([], 'j1'), []);
});
