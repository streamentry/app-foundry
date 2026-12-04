import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBackup, parseBackup, toCSV } from '../src/domain/exporting.ts';
import { moved, sortChecklist, starterItems, STARTER_LINES, toggled } from '../src/domain/checklist.ts';
import { makeCheckItem, makeEntry, makeServiceItem, makeVessel } from '../src/domain/vessel.ts';
import { entry, kit, oil, paint, reading, sloop, vessel } from './fixtures.mjs';

const check = (id, position, extra = {}) => makeCheckItem({ id, vesselId: 'v1', text: `Item ${id}`, position, doneOn: null, ...extra });
const full = () => ({
  vessels: [vessel, sloop],
  readings: [reading('r1', '2026-05-01', 120)],
  items: [oil, paint],
  entries: [entry('e1', 'i1', '2026-04-01', 100, { costMinor: 4500 })],
  equipment: [kit('q1', '2027-06-01')],
  checklist: [check('c1', 0)],
});

test('validation rejects bad input', () => {
  assert.throws(() => makeVessel({ ...vessel, name: '  ' }), /required/);
  assert.throws(() => makeVessel({ ...vessel, type: 'yacht' }), /Unknown/);
  assert.throws(() => makeServiceItem({ ...oil, intervalMonths: 0 }), RangeError);
  assert.throws(() => makeServiceItem({ ...oil, intervalHours: 1.5 }), RangeError);
  assert.throws(() => makeServiceItem({ ...oil, kind: 'other', label: '' }), /required/);
  assert.throws(() => makeEntry({ ...entry('x', 'i1', '2026-01-01', null), costMinor: -1 }), RangeError);
  assert.throws(() => makeEntry({ ...entry('x', 'i1', '2026-01-01', null), doneBy: 'friend' }), RangeError);
  assert.equal(makeEntry({ ...entry('x', 'i1', '2026-01-01', null), meterReset: true }).meterReset, false);
  assert.throws(() => kit('q', '2026-02-30'), RangeError);
});

test('CSV escapes quotes and neutralises spreadsheet formulas', () => {
  const r = full();
  r.entries = [entry('e1', 'i1', '2026-04-01', 100, { note: '=HYPERLINK("x")' })];
  r.equipment = [kit('q1', '2027-06-01', { notes: 'a, "b"' })];
  r.vessels = [{ ...vessel, name: '@Otter' }];
  const lines = toCSV(r).split('\r\n');
  assert.equal(lines[0], 'Vessel,Vessel type,Record,Item,Date,Engine hours,Done by,Cost,Note');
  assert.ok(lines[1].startsWith("'@Otter,Powerboat,Service,Engine oil,2026-04-01,100.0,DIY,,"));
  assert.ok(lines[1].endsWith(`"'=HYPERLINK(""x"")"`));
  assert.ok(lines[2].includes('Meter reading'));
  assert.ok(lines[3].includes('"a, ""b"""'));
  assert.ok(lines[3].includes('Expiry date (owner-entered)'));
});

test('backup round-trips every collection', () => {
  const json = JSON.stringify(makeBackup(full(), new Date('2026-12-04T00:00:00Z')));
  const restored = parseBackup(json);
  const { format, version, exportedAt, ...records } = restored;
  assert.equal(format, 'hullledger-backup');
  assert.equal(version, 1);
  assert.equal(exportedAt, '2026-12-04T00:00:00.000Z');
  assert.deepEqual(records, full());
});

test('backup rejects foreign files, versions, duplicates, broken links and bad meters', () => {
  const json = JSON.stringify(makeBackup(full(), new Date()));
  const mutate = (fn) => { const b = JSON.parse(json); fn(b); return JSON.stringify(b); };
  assert.throws(() => parseBackup('not json'), /not a HullLedger backup/);
  assert.throws(() => parseBackup('{"format":"acrefolio-backup"}'), /not a HullLedger backup/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 0; })), /not supported/);
  assert.throws(() => parseBackup(mutate((b) => { delete b.version; })), /no version/);
  assert.throws(() => parseBackup(mutate((b) => { delete b.checklist; })), /incomplete/);
  assert.throws(() => parseBackup(mutate((b) => { b.vessels.push(b.vessels[0]); })), /duplicate/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].itemId = 'gone'; })), /missing service item/);
  assert.throws(() => parseBackup(mutate((b) => { b.equipment[0].vesselId = 'gone'; })), /missing vessel/);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[0].id = 'e1'; })), /reuses an id/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].costMinor = 1.5; })), /Cost/);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[0].tenths = '120'; })), /not a number/);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[0].tenths = 500; })), /backwards for Sea Otter/);
  assert.doesNotThrow(() => parseBackup(mutate((b) => { b.readings[0].tenths = 500; b.readings[0].meterReset = true; })));
  assert.throws(() => parseBackup(mutate((b) => { b.readings = Array.from({ length: 50_001 }, () => b.readings[0]); })), /too large/);
});

test('launch-prep list: starters, ticking, reordering', () => {
  let n = 0;
  const starters = starterItems('v1', [check('c1', 0)], () => `s${n++}`);
  assert.equal(starters.length, STARTER_LINES.length);
  assert.equal(starters[0].position, 1);
  assert.throws(() => starterItems('v1', Array.from({ length: 75 }, (_, i) => check(`x${i}`, i)), () => 'z'), /full/);
  const ticked = toggled(check('c1', 0), '2026-12-04');
  assert.equal(ticked.doneOn, '2026-12-04');
  assert.equal(toggled(ticked, '2026-12-05').doneOn, null);
  const list = [check('a', 0), check('b', 1), check('c', 2)];
  assert.deepEqual(moved(list, 'c', -1).map((i) => [i.id, i.position]), [['c', 1], ['b', 2]]);
  assert.deepEqual(moved(list, 'a', -1), []);
  assert.deepEqual(moved(list, 'c', 1), []);
  const tied = [check('a', 0), check('b', 0)];
  assert.deepEqual(sortChecklist([...tied, ...moved(tied, 'a', 1)].filter((x, i, all) => all.findLastIndex((y) => y.id === x.id) === i)).map((i) => i.id), ['b', 'a']);
});
