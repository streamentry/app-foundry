import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BACKUP_FORMAT, BACKUP_VERSION, closeFinding, FINDING_HEADER, findingsToCSV, makeBackup, makeBuilding, makeFinding,
  makeInterval, makeTask, makeUnit, makeVisit, parseBackup, parseInterval, STARTER_TEMPLATES, starterTemplates, TASK_HEADER,
  tasksToCSV, VISIT_HEADER, visitsToCSV,
} from '../src/domain/index.ts';
import { buildings, findings, records, TODAY, units, visits, tasks } from './fixtures.mjs';

const clone = () => JSON.parse(JSON.stringify(makeBackup(records, new Date('2026-12-05T10:00:00Z'))));
const reject = (mutate, pattern) => {
  const b = clone();
  mutate(b);
  assert.throws(() => parseBackup(JSON.stringify(b)), (e) => e instanceof RangeError && (!pattern || pattern.test(e.message)));
};

test('interval parsing is strict whole months from 1 to 120', () => {
  assert.equal(parseInterval(''), null);
  assert.equal(parseInterval(' 12 '), 12);
  assert.equal(parseInterval('60'), 60);
  for (const bad of ['1.5', '-1', '1e2', '0', '121', 'abc', '12 months']) assert.throws(() => parseInterval(bad), RangeError, bad);
  assert.throws(() => makeInterval(2.5), RangeError);
  assert.equal(makeInterval(120), 120);
});

test('records validate required text, limits and control characters', () => {
  assert.throws(() => makeBuilding({ id: 'b', name: '  ', address: '', accessNotes: '' }), /required/);
  assert.throws(() => makeBuilding({ id: 'b', name: 'x'.repeat(81), address: '', accessNotes: '' }), /80 characters/);
  assert.equal(makeBuilding({ id: 'b', name: 'A\u0000B\u0007 ', address: '', accessNotes: '' }).name, 'AB');
  assert.throws(() => makeBuilding({ id: '', name: 'A', address: '', accessNotes: '' }), /Missing id/);
  assert.throws(() => makeUnit({ ...units[0], type: 'rocket' }), /Unknown unit type/);
  assert.throws(() => makeTask({ ...tasks[0], intervalMonths: 0 }), RangeError);
  assert.throws(() => makeTask({ ...tasks[0], lastDone: '2026-02-30' }), RangeError);
});

test('a visit cannot list a task twice and keeps task names', () => {
  const dup = { taskId: 't1', name: 'Monthly maintenance visit' };
  assert.throws(() => makeVisit({ ...visits[0], completed: [dup, dup] }), /twice/);
  assert.equal(makeVisit({ ...visits[0], completed: [{ taskId: null, name: 'Deleted task' }] }).completed[0].taskId, null);
  assert.throws(() => makeVisit({ ...visits[0], date: '2026-13-01' }), RangeError);
});

test('finding lifecycle: open, close with date and resolution, history kept', () => {
  const open = findings[0];
  assert.equal(open.closedOn, null);
  const closed = closeFinding(open, '2026-11-02', 'Gibs replaced');
  assert.equal(closed.closedOn, '2026-11-02');
  assert.equal(closed.resolution, 'Gibs replaced');
  assert.equal(open.closedOn, null);
  assert.throws(() => closeFinding(open, '2026-11-02', '  '), /resolved/);
  assert.throws(() => closeFinding(open, '2026-10-01', 'Early'), /before it was opened/);
  assert.throws(() => closeFinding(closed, '2026-11-03', 'Again'), /already closed/);
  assert.throws(() => makeFinding({ ...open, resolution: 'Stray text' }), /closed finding/);
  assert.throws(() => makeFinding({ ...open, priority: 'urgent' }), /Unknown priority/);
  assert.equal(makeFinding({ ...open, redTagged: true }).redTagged, true);
});

test('starter templates are generic names with editable intervals', () => {
  const names = starterTemplates().map((t) => t.name);
  assert.deepEqual(names, STARTER_TEMPLATES.map((t) => t.name));
  assert.equal(names.length, 6);
  assert.deepEqual(starterTemplates().map((t) => t.intervalMonths), [1, 12, 60, 3, 3, 6]);
  assert.equal(new Set(starterTemplates().map((t) => t.id)).size, 6);
});

test('backup round-trips exactly', () => {
  const backup = makeBackup(records, new Date('2026-12-05T10:00:00Z'));
  assert.equal(backup.format, BACKUP_FORMAT);
  assert.equal(backup.version, BACKUP_VERSION);
  const parsed = parseBackup(JSON.stringify(backup));
  assert.deepEqual(parsed, backup);
  assert.equal(parsed.exportedAt, '2026-12-05T10:00:00.000Z');
});

test('an empty backup is valid', () => {
  const empty = makeBackup({ templates: [], buildings: [], units: [], tasks: [], visits: [], findings: [] }, new Date());
  assert.equal(parseBackup(JSON.stringify(empty)).buildings.length, 0);
});

test('backup rejects malformed files', () => {
  assert.throws(() => parseBackup('{not json'), /not a HoistLog backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  reject((b) => { b.format = 'other'; }, /not a HoistLog backup/);
  reject((b) => { b.version = 2; }, /newer version/);
  reject((b) => { b.version = 0; }, /not supported/);
  reject((b) => { delete b.findings; }, /incomplete/);
  reject((b) => { b.buildings = 'x'; }, /incomplete/);
  reject((b) => { b.tasks[0].intervalMonths = 0; });
  reject((b) => { b.tasks[0].intervalMonths = 1.5; });
  reject((b) => { b.tasks[0].lastDone = '2026-02-30'; });
  reject((b) => { b.units[0].type = 'rocket'; }, /Unknown unit type/);
  reject((b) => { b.buildings[0].name = 5; }, /missing/);
  reject((b) => { b.visits[0].callback = 'yes'; }, /true or false/);
  reject((b) => { b.buildings = Array.from({ length: 501 }, (_, i) => ({ ...b.buildings[0], id: `x${i}` })); }, /too large/);
});

test('backup rejects duplicate ids and broken foreign keys', () => {
  reject((b) => { b.buildings.push({ ...b.buildings[0] }); }, /duplicate buildings/);
  reject((b) => { b.tasks.push({ ...b.tasks[0] }); }, /duplicate tasks/);
  reject((b) => { b.units[0].buildingId = 'ghost'; }, /missing building/);
  reject((b) => { b.tasks[0].unitId = 'ghost'; }, /missing unit/);
  reject((b) => { b.visits[0].unitId = 'ghost'; }, /missing unit/);
  reject((b) => { b.visits[0].buildingId = 'bB'; }, /wrong building/);
  reject((b) => { b.visits[0].completed[0].taskId = 't3'; }, /another unit/);
  reject((b) => { b.visits[0].completed[0].taskId = 'ghost'; }, /another unit/);
  reject((b) => { b.findings[0].unitId = 'ghost'; }, /missing unit/);
  reject((b) => { b.findings[0].buildingId = 'bB'; }, /wrong building/);
  reject((b) => { b.findings[0].visitId = 'ghost'; }, /wrong visit/);
  reject((b) => { b.findings[2].resolution = ''; }, /resolved/);
  reject((b) => { b.findings[0].resolution = 'text'; }, /closed finding/);
});

test('backup keeps a null task id on a visit whose task was deleted', () => {
  const b = clone();
  b.visits[0].completed[0].taskId = null;
  assert.equal(parseBackup(JSON.stringify(b)).visits[0].completed[0].taskId, null);
});

test('visit CSV has the header, a row per visit and neutralised formulas', () => {
  const evil = [{ ...buildings[0], name: '=HYPERLINK("http://x","y")' }, ...buildings.slice(1)];
  const csv = visitsToCSV(evil, units, [{ ...visits[0], notes: '+cmd, with "quote"' }], findings);
  const lines = csv.split('\r\n');
  assert.equal(lines[0], VISIT_HEADER.join(','));
  assert.ok(lines[1].startsWith(`2026-10-15,"'=HYPERLINK(""http://x"",""y"")",Car 1,No,Monthly maintenance visit,`));
  assert.ok(lines[1].includes(`"'+cmd, with ""quote"""`));
  assert.ok(lines[1].endsWith('Door gibs worn'));
  assert.equal(lines.at(-1), '');
});

test('task CSV lists status words and next due dates', () => {
  const lines = tasksToCSV(buildings, units, tasks, TODAY).split('\r\n');
  assert.equal(lines[0], TASK_HEADER.join(','));
  assert.equal(lines[1], 'Alpha Tower,Car 1 (Traction),Annual test,12,2026-06-01,2027-06-01,OK');
  assert.equal(lines[2], 'Alpha Tower,Car 1 (Traction),Monthly maintenance visit,1,2026-10-15,2026-11-15,OVERDUE');
  assert.equal(lines.at(-2), 'Birch Court,Freight (Freight),Pit inspection,6,,,NO DATE');
  assert.equal(lines.length, tasks.length + 2);
});

test('finding CSV records open and closed history', () => {
  const lines = findingsToCSV(buildings, units, findings).split('\r\n');
  assert.equal(lines[0], FINDING_HEADER.join(','));
  assert.equal(lines[1], 'Birch Court,Freight,2026-09-01,Medium,No,Closed,2026-09-15,Pit ladder loose,Re-fastened');
  assert.equal(lines[2], 'Alpha Tower,Car 1,2026-10-15,High,No,Open,,Door gibs worn,');
  assert.equal(lines[3], 'Birch Court,Freight,2026-11-01,Low,No,Open,,Cab light flickers,');
});
