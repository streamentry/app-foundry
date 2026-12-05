import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assertLinks, BACKUP_FORMAT, makeBackup, MAX_BACKUP_JOBS, parseBackup,
} from '../src/domain/backup.ts';
import { csvCell, EQUIPMENT_HEADER, equipmentCSV, READINGS_HEADER, readingsCSV } from '../src/domain/csv.ts';
import { summarizeJob } from '../src/domain/drying.ts';
import { makeEquipment, makeJob, makePoint, makeReading, makeRoom } from '../src/domain/model.ts';
import { esc, reportHtml } from '../src/domain/reportHtml.ts';
import { formatReminderTime, parseReminderTime } from '../src/domain/reminder.ts';

const TODAY = '2026-12-05';
const job = makeJob({ id: 'j1', name: '=HYPERLINK("x")', address: 'A, "B"', lossDate: '2026-12-01', categoryLabel: 'Clean water', classLabel: 'Class 2', notes: 'n', closedOn: null, closedEarly: false });
const room = makeRoom({ id: 'r1', jobId: 'j1', name: 'Kitchen <1>', position: 0 });
const point = makePoint({ id: 'p1', jobId: 'j1', roomId: 'r1', material: '+Drywall', location: 'North', mode: '%MC', goalTenths: 120, position: 0 });
const r1 = makeReading({ id: 'a1', jobId: 'j1', pointId: 'p1', date: '2026-12-04', tenths: 180, recordedAt: '2026-12-04T09:00:00.000Z', editedAt: null, originalTenths: null });
const r2 = makeReading({ id: 'a2', jobId: 'j1', pointId: 'p1', date: TODAY, tenths: 110, recordedAt: '2026-12-05T09:00:00.000Z', editedAt: '2026-12-05T11:00:00.000Z', originalTenths: 135 });
const eq = makeEquipment({ id: 'e1', jobId: 'j1', roomId: 'r1', kind: 'airMover', label: '@AM-7', placedOn: '2026-12-02', removedOn: null });
const data = { jobs: [job], rooms: [room], points: [point], readings: [r1, r2], equipment: [eq] };

test('csv cells neutralise formulas and quote specials', () => {
  assert.equal(csvCell('=1+1'), "'=1+1");
  for (const lead of ['+', '-', '@', '\t', '\r']) assert.ok(csvCell(`${lead}x`).includes(`'${lead}x`), lead);
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell('plain'), 'plain');
});

test('readings csv has one row per reading with day numbers, goal flag and edit trail', () => {
  const lines = readingsCSV(data).trimEnd().split('\r\n');
  assert.equal(lines.length, 3);
  assert.equal(lines[0], READINGS_HEADER.join(','));
  assert.ok(lines[1].startsWith('"\'=HYPERLINK(""x"")"'));
  assert.ok(lines[1].includes(',2026-12-04,1,18.0,No,'));
  assert.ok(lines[2].includes(',2026-12-05,2,11.0,Yes,2026-12-05T09:00:00.000Z,2026-12-05T11:00:00.000Z,13.5'));
  assert.ok(lines[1].includes("'+Drywall"));
});

test('equipment csv gives inclusive days', () => {
  const lines = equipmentCSV(data, TODAY).trimEnd().split('\r\n');
  assert.equal(lines[0], EQUIPMENT_HEADER.join(','));
  assert.ok(lines[1].includes("Air mover,'@AM-7,Kitchen <1>,2026-12-02,,4,Yes"));
});

test('backup round-trips the whole collection', () => {
  const backup = makeBackup(data, new Date('2026-12-05T12:00:00Z'));
  assert.equal(backup.format, BACKUP_FORMAT);
  const back = parseBackup(JSON.stringify(backup));
  assert.deepEqual(back.jobs, data.jobs);
  assert.deepEqual(back.rooms, data.rooms);
  assert.deepEqual(back.points, data.points);
  assert.deepEqual(back.readings, data.readings);
  assert.deepEqual(back.equipment, data.equipment);
  assert.equal(back.exportedAt, '2026-12-05T12:00:00.000Z');
  assert.equal(parseBackup(JSON.stringify(makeBackup({ jobs: [], rooms: [], points: [], readings: [], equipment: [] }, new Date()))).jobs.length, 0);
});

function mutate(fn) {
  const copy = JSON.parse(JSON.stringify(makeBackup(data, new Date())));
  fn(copy);
  return JSON.stringify(copy);
}

test('backup restore rejects malformed or inconsistent files', () => {
  assert.throws(() => parseBackup('not json'), /not a DryTrace backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.format = 'other'; })), /not a DryTrace backup/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 0; })), /not supported/);
  assert.throws(() => parseBackup(mutate((b) => { delete b.readings; })), /incomplete/);
  assert.throws(() => parseBackup(mutate((b) => { b.jobs = Array.from({ length: MAX_BACKUP_JOBS + 1 }, () => b.jobs[0]); })), /too large/);
  assert.throws(() => parseBackup(mutate((b) => { b.jobs.push({ ...b.jobs[0] }); })), /duplicate jobs/);
  assert.throws(() => parseBackup(mutate((b) => { b.rooms[0].jobId = 'zzz'; })), /missing job/);
  assert.throws(() => parseBackup(mutate((b) => { b.points[0].roomId = 'zzz'; })), /missing room/);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[0].pointId = 'zzz'; })), /missing point/);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[1].date = b.readings[0].date; })), /two readings/);
  assert.throws(() => parseBackup(mutate((b) => { b.equipment[0].roomId = 'zzz'; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[0].tenths = 1.5; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[0].tenths = '5'; })), /not a number/);
  assert.throws(() => parseBackup(mutate((b) => { b.jobs[0].lossDate = '2026-13-40'; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.jobs[0].closedEarly = 'yes'; })), /true or false/);
  assert.throws(() => parseBackup(mutate((b) => { b.equipment[0].kind = 'laser'; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[0].editedAt = '2026-12-05T11:00:00.000Z'; })), /original value/);
});

test('link validation catches readings or points tied to the wrong job', () => {
  const other = makeJob({ ...job, id: 'j2' });
  assert.throws(() => assertLinks({ ...data, jobs: [job, other], points: [{ ...point, jobId: 'j2' }] }), /wrong job/);
  assert.throws(() => assertLinks({ ...data, jobs: [job, other], readings: [{ ...r1, jobId: 'j2' }, r2] }), /wrong job/);
  const otherRoom = makeRoom({ id: 'r9', jobId: 'j2', name: 'Other', position: 0 });
  assert.throws(() => assertLinks({ ...data, jobs: [job, other], rooms: [room, otherRoom], equipment: [{ ...eq, roomId: 'r9' }] }), /another job/);
  assert.doesNotThrow(() => assertLinks(data));
});

test('report html escapes every interpolated string and lists edits', () => {
  assert.equal(esc(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  const evil = makeJob({ ...job, name: '<script>alert(1)</script>', address: '"><img src=x>', notes: '<b>n</b>' });
  const evilRoom = makeRoom({ ...room, name: '<i>room</i>' });
  const evilPoint = makePoint({ ...point, material: '<u>m</u>' });
  const summary = summarizeJob(evil, [evilRoom], [evilPoint], [r1, r2], [{ ...eq, label: '<x>' }], TODAY);
  const html = reportHtml(summary, [r1, r2], TODAY, '2026-12-05T12:00:00Z');
  for (const raw of ['<script>', '<img', '<b>n', '<i>room', '<u>m', '<x>']) assert.ok(!html.includes(raw), raw);
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('first value 13.5, now 11.0'));
  assert.ok(html.includes('11.0 *'));
  assert.ok(html.includes('AT GOAL'));
  assert.ok(html.includes('(today 2026-12-05 − placed 2026-12-02) + 1 = 3 + 1 = 4 days'));
  assert.ok(html.includes('Day 1<br>2026-12-04'));
});

test('report splits many reading days into column groups', () => {
  const many = Array.from({ length: 12 }, (_, i) => makeReading({
    id: `m${i}`, jobId: 'j1', pointId: 'p1', date: `2026-11-${String(10 + i).padStart(2, '0')}`, tenths: 300 - i * 10,
    recordedAt: '2026-11-10T09:00:00.000Z', editedAt: null, originalTenths: null,
  }));
  const html = reportHtml(summarizeJob(job, [room], [point], many, [], TODAY), many, TODAY, 'x');
  assert.equal(html.match(/<table>/g).length, 2);
  assert.equal(html.match(/<th>Status<\/th>/g).length, 1);
});

test('reminder time parsing', () => {
  assert.deepEqual(parseReminderTime('17:05'), { hour: 17, minute: 5 });
  assert.equal(parseReminderTime('24:00'), null);
  assert.equal(parseReminderTime('7:5'), null);
  assert.equal(parseReminderTime('12:60'), null);
  assert.equal(formatReminderTime({ hour: 7, minute: 5 }), '07:05');
});
