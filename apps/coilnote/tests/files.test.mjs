import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BACKUP_FORMAT, CSV_HEADER, MAX_BACKUP_EQUIPMENT, MAX_BACKUP_VISITS, csvCell, makeBackup, parseBackup, toCSV,
} from '../src/domain/backup.ts';
import { EMPTY_READING, NO_TARGETS, makeEquipment, makeVisit } from '../src/domain/model.ts';

const targets = { superheat: { target: 120, tolerance: 50 }, subcooling: null, split: { min: 160, max: 220 } };
const equipment = (over = {}) => makeEquipment({
  id: 'e1', site: 'Maple Street', name: 'Upstairs AC', make: 'Acme', model: 'X-1', serial: 'S123', kind: 'heatPump',
  refrigerant: 'R-410A', metering: 'fixedOrifice', filterSize: '', locationNote: '', targets, ...over,
});
const visit = (over = {}) => makeVisit({
  id: 'v1', equipmentId: 'e1', visitedOn: '2026-12-05',
  reading: { ...EMPTY_READING, suctionSat: 410, suctionLine: 520, returnAir: 780, supplyAir: 600, ambient: -50 },
  addedTenths: 85, addedUnit: 'oz', notes: 'ok', targets, ...over,
});

test('csvCell neutralises spreadsheet formulas and quotes special characters', () => {
  for (const lead of ['=', '+', '-', '@', '\t', '\r']) assert.ok(csvCell(`${lead}1+1`).replace(/^"/, '').startsWith("'"), JSON.stringify(lead));
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
});

test('CSV has a header, one row per visit, status words and untouched negative numbers', () => {
  const csv = toCSV([equipment()], [visit()], 'F');
  const lines = csv.trimEnd().split('\r\n');
  assert.equal(lines.length, 2);
  assert.equal(lines[0].split(',').length, CSV_HEADER.length);
  const cells = lines[1].split(',');
  assert.equal(cells.length, CSV_HEADER.length);
  assert.equal(cells[CSV_HEADER.indexOf('Suction line')], '52.0');
  assert.equal(cells[CSV_HEADER.indexOf('Superheat')], '11.0');
  assert.equal(cells[CSV_HEADER.indexOf('Superheat status')], 'WITHIN TARGET');
  assert.equal(cells[CSV_HEADER.indexOf('Subcooling status')], 'NEEDS INPUT');
  assert.equal(cells[CSV_HEADER.indexOf('Split')], '18.0');
  assert.equal(cells[CSV_HEADER.indexOf('Outdoor ambient')], '-5.0');
  assert.equal(cells[CSV_HEADER.indexOf('Refrigerant added')], '8.5');
  assert.equal(cells[CSV_HEADER.indexOf('Added unit')], 'oz');
  assert.equal(cells[CSV_HEADER.indexOf('Temperature unit')], '°F');
  assert.ok(csv.endsWith('\r\n'));
});

test('CSV honours the display unit and guards user text', () => {
  const csv = toCSV([equipment({ name: '=cmd|calc', site: '@home' })], [visit({ notes: '+1 call back' })], 'C');
  const cells = csv.trimEnd().split('\r\n')[1].split(',');
  assert.equal(cells[0], "'@home");
  assert.equal(cells[1], "'=cmd|calc");
  assert.equal(cells[CSV_HEADER.indexOf('Superheat')], '6.1');
  assert.equal(cells[CSV_HEADER.indexOf('Temperature unit')], '°C');
  assert.equal(cells[CSV_HEADER.length - 1], "'+1 call back");
});

test('CSV skips visits whose equipment is missing and sorts oldest first inside a unit', () => {
  const rows = toCSV([equipment()], [visit({ id: 'v2', visitedOn: '2026-12-06' }), visit(), visit({ id: 'v9', equipmentId: 'gone' })], 'F')
    .trimEnd().split('\r\n');
  assert.equal(rows.length, 3);
  assert.ok(rows[1].includes('2026-12-05') && rows[2].includes('2026-12-06'));
});

test('backup round-trips equipment, visits and target snapshots exactly', () => {
  const eq = [equipment(), equipment({ id: 'e2', name: 'Roof unit', kind: 'packageUnit', targets: NO_TARGETS })];
  const vs = [visit(), visit({ id: 'v2', equipmentId: 'e2', targets: NO_TARGETS })];
  const backup = makeBackup(eq, vs, new Date('2026-12-05T10:00:00Z'));
  assert.equal(backup.format, BACKUP_FORMAT);
  const parsed = parseBackup(JSON.stringify(backup));
  assert.deepEqual(parsed.equipment, eq);
  assert.deepEqual(parsed.visits, vs);
  assert.equal(parsed.exportedAt, '2026-12-05T10:00:00.000Z');
  assert.deepEqual(parseBackup(JSON.stringify(makeBackup([], [], new Date()))).visits, []);
});

test('backup restore rejects every kind of malformed file before anything is written', () => {
  const good = JSON.parse(JSON.stringify(makeBackup([equipment()], [visit()], new Date())));
  const fail = (mutate, pattern) => {
    const copy = JSON.parse(JSON.stringify(good));
    mutate(copy);
    assert.throws(() => parseBackup(JSON.stringify(copy)), pattern);
  };
  assert.throws(() => parseBackup('not json'), /not a CoilNote backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  assert.throws(() => parseBackup('null'), RangeError);
  fail((b) => { b.format = 'other'; }, /not a CoilNote backup/);
  fail((b) => { b.version = 2; }, /newer version/);
  fail((b) => { b.version = 0; }, /not supported/);
  fail((b) => { delete b.visits; }, /incomplete/);
  fail((b) => { b.equipment.push(b.equipment[0]); }, /duplicate equipment/);
  fail((b) => { b.visits.push(b.visits[0]); }, /duplicate visits/);
  fail((b) => { b.visits[0].equipmentId = 'ghost'; }, /missing equipment/);
  fail((b) => { b.visits[0].reading.suctionSat = '41'; }, /not a number/);
  fail((b) => { b.visits[0].reading.suctionSat = 41.5; }, /out of range/);
  fail((b) => { b.visits[0].reading = { suctionSat: null }; }, /at least one temperature/);
  fail((b) => { b.visits[0].addedUnit = 'lb'; }, /unknown refrigerant unit/);
  fail((b) => { b.visits[0].visitedOn = '2026-13-01'; }, RangeError);
  fail((b) => { b.visits[0].targets.split = { min: 300, max: 100 }; }, /minimum/);
  fail((b) => { b.equipment[0].targets.superheat = { target: 100 }; }, /not a number/);
  fail((b) => { b.equipment[0].name = ''; }, /required/);
  fail((b) => { b.equipment[0].kind = 'boiler'; }, /Unknown equipment kind/);
  fail((b) => { b.equipment[0].id = 'x y'; }, /not valid/);
  fail((b) => { delete b.equipment[0].site; }, /site/);
  fail((b) => { b.visits[0] = 5; }, /not valid/);
  fail((b) => { b.equipment = new Array(MAX_BACKUP_EQUIPMENT + 1).fill(b.equipment[0]); }, /too large/);
  fail((b) => { b.visits = new Array(MAX_BACKUP_VISITS + 1).fill(b.visits[0]); }, /too large/);
});
