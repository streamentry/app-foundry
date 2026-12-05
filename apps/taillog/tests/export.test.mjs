import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BACKUP_FORMAT, BACKUP_VERSION, csvCell, dueForAircraft, ITEMS_CSV_HEADER, itemsToCSV, LOG_CSV_HEADER, logToCSV, makeAircraft,
  makeBackup, makeItem, makeLogEntry, makeTachReading, parseBackup, planReminders,
} from '../src/domain/index.ts';

const plane = makeAircraft({
  id: 'a1', tail: 'N123AB', makeModel: 'Example 172', serial: 'SN-1', engineNote: 'Overhauled 2020', tachTenths: 12450,
  tachDate: '2026-12-01', leadTenths: 100, leadDays: 30,
});
const annual = makeItem({
  id: 'i1', aircraftId: 'a1', name: 'Annual inspection', intervalTenths: null, intervalMonths: 12, endOfMonth: true,
  lastDoneDate: '2026-03-15', lastDoneTenths: 11000, starter: false, notes: '',
});
const oil = makeItem({
  id: 'i2', aircraftId: 'a1', name: 'Oil change', intervalTenths: 500, intervalMonths: null, endOfMonth: false,
  lastDoneDate: '2026-12-01', lastDoneTenths: 12450, starter: false, notes: '',
});
const entry = makeLogEntry({
  id: 'e1', aircraftId: 'a1', date: '2026-12-01', tachTenths: 12450, description: 'Oil and filter', performedBy: 'A. Mechanic',
  certNumber: 'AP-0001', itemIds: ['i2'], notes: 'Used 8 qt, "Brand X"',
});
const reading = makeTachReading({ id: 't1', aircraftId: 'a1', date: '2026-12-01', tenths: 12450, kind: 'reading' });
const good = () => makeBackup([plane], [annual, oil], [entry], [reading], new Date('2026-12-05T10:00:00Z'));

test('csv cells neutralise spreadsheet formulas and escape quotes', () => {
  for (const lead of ['=', '+', '-', '@', '\t', '\r']) assert.ok(csvCell(`${lead}SUM(A1)`).includes(`'${lead}`), JSON.stringify(lead));
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell('-5'), "'-5");
});

test('log csv lists entries oldest first with item names and sanitised cells', () => {
  const evil = makeLogEntry({ ...entry, id: 'e2', date: '2026-01-05', description: '=HYPERLINK("http://x")', itemIds: [], notes: '' });
  const csv = logToCSV([plane], [annual, oil], [entry, evil]);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], LOG_CSV_HEADER.join(','));
  assert.match(lines[1], /^N123AB,2026-01-05,"1,245\.0","'=HYPERLINK/);
  assert.match(lines[2], /^N123AB,2026-12-01,"1,245\.0",Oil and filter,A\. Mechanic,AP-0001,Oil change,"Used 8 qt, ""Brand X"""$/);
  assert.equal(lines.length, 3);
  assert.ok(csv.endsWith('\r\n'));
});

test('items csv carries the computed due values', () => {
  const dues = dueForAircraft(plane, [annual, oil], '2026-12-05');
  const csv = itemsToCSV([plane], dues);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], ITEMS_CSV_HEADER.join(','));
  const annualLine = lines.find((l) => l.includes('Annual inspection'));
  assert.match(annualLine, /^N123AB,Annual inspection,,12,Yes,2026-03-15,"1,100\.0",,2027-03-31,OK,\d+ days left$/);
  const oilLine = lines.find((l) => l.includes('Oil change'));
  assert.match(oilLine, /^N123AB,Oil change,50\.0,,,2026-12-01,"1,245\.0","1,295\.0",,OK,50\.0 hr left$/);
});

test('backup round-trips exactly', () => {
  const b = good();
  assert.equal(b.format, BACKUP_FORMAT);
  assert.equal(b.version, BACKUP_VERSION);
  const back = parseBackup(JSON.stringify(b));
  assert.deepEqual(back.aircraft, b.aircraft);
  assert.deepEqual(back.items, b.items);
  assert.deepEqual(back.entries, b.entries);
  assert.deepEqual(back.readings, b.readings);
  assert.equal(back.exportedAt, '2026-12-05T10:00:00.000Z');
  const empty = parseBackup(JSON.stringify(makeBackup([], [], [], [], new Date())));
  assert.equal(empty.aircraft.length, 0);
});

test('backup rejects wrong files, versions and shapes without partial results', () => {
  const b = good();
  const mutate = (fn) => { const o = JSON.parse(JSON.stringify(b)); fn(o); return JSON.stringify(o); };
  assert.throws(() => parseBackup('not json'), /not a TailLog backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  assert.throws(() => parseBackup('null'), RangeError);
  assert.throws(() => parseBackup(mutate((o) => { o.format = 'certoak-backup'; })), /not a TailLog backup/);
  assert.throws(() => parseBackup(mutate((o) => { o.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(mutate((o) => { o.version = 0; })), /not supported/);
  assert.throws(() => parseBackup(mutate((o) => { delete o.readings; })), /incomplete/);
  assert.throws(() => parseBackup(mutate((o) => { o.items[0].intervalMonths = 'twelve'; })), /not a number/);
  assert.throws(() => parseBackup(mutate((o) => { o.items[0].endOfMonth = 'yes'; })), /true or false/);
  assert.throws(() => parseBackup(mutate((o) => { o.aircraft[0].tachTenths = 1.5; })), RangeError);
  assert.throws(() => parseBackup(mutate((o) => { o.aircraft[0].tachDate = '2026-02-30'; })), RangeError);
  assert.throws(() => parseBackup(mutate((o) => { o.entries[0].itemIds = 'i2'; })), /list of text/);
  assert.throws(() => parseBackup(mutate((o) => { o.readings[0].kind = 'guess'; })), RangeError);
});

test('backup rejects broken links across the whole collection', () => {
  const b = good();
  const mutate = (fn) => { const o = JSON.parse(JSON.stringify(b)); fn(o); return JSON.stringify(o); };
  assert.throws(() => parseBackup(mutate((o) => { o.items[0].aircraftId = 'ghost'; })), /items for a missing aircraft/);
  assert.throws(() => parseBackup(mutate((o) => { o.entries[0].aircraftId = 'ghost'; })), /entries for a missing aircraft/);
  assert.throws(() => parseBackup(mutate((o) => { o.readings[0].aircraftId = 'ghost'; })), /tach readings for a missing aircraft/);
  assert.throws(() => parseBackup(mutate((o) => { o.entries[0].itemIds = ['ghost']; })), /missing item/);
  assert.throws(() => parseBackup(mutate((o) => {
    o.aircraft.push({ ...o.aircraft[0], id: 'a2', tail: 'N999ZZ' });
    o.entries[0].aircraftId = 'a2';
  })), /another aircraft/);
  assert.throws(() => parseBackup(mutate((o) => { o.items[1].id = 'i1'; })), /duplicate items/);
  assert.throws(() => parseBackup(mutate((o) => { o.aircraft.push({ ...o.aircraft[0], id: 'a2' }); })), /duplicate tail/);
  assert.throws(() => parseBackup(mutate((o) => { o.entries.push({ ...o.entries[0] }); })), /duplicate entries/);
  assert.throws(() => parseBackup(mutate((o) => { o.readings.push({ ...o.readings[0] }); })), /duplicate tach/);
});

test('one bad record late in the file rejects the whole file', () => {
  const o = JSON.parse(JSON.stringify(good()));
  o.entries.push({ ...o.entries[0], id: 'e9', description: '' });
  assert.throws(() => parseBackup(JSON.stringify(o)), /required/);
});

test('reminders: one per calendar item on the day it enters DUE SOON', () => {
  const plan = planReminders([plane], [annual, oil], '2026-12-05');
  assert.equal(plan.length, 1, 'hours-only items are never dated');
  assert.equal(plan[0].on, '2027-03-01');
  assert.equal(plan[0].key, 'soon-i1');
  assert.match(plan[0].title, /^N123AB: Annual inspection due soon$/);
  assert.match(plan[0].body, /2027-03-31/);
});

test('reminders skip items already due soon or overdue and respect each aircraft lead', () => {
  assert.equal(planReminders([plane], [annual], '2027-03-02').length, 0);
  assert.equal(planReminders([plane], [annual], '2027-03-01').length, 1);
  const long = makeAircraft({ ...plane, leadDays: 60 });
  assert.equal(planReminders([long], [annual], '2026-12-05')[0].on, '2027-01-30');
  const none = makeItem({ ...annual, lastDoneDate: null });
  assert.equal(planReminders([plane], [none], '2026-12-05').length, 0);
  const other = makeItem({ ...annual, id: 'i9', aircraftId: 'a2' });
  assert.equal(planReminders([plane], [other], '2026-12-05').length, 0);
});

test('reminders are sorted by date', () => {
  const early = makeItem({ ...annual, id: 'i3', name: 'Early', lastDoneDate: '2026-02-10', intervalMonths: 12, endOfMonth: false });
  const plan = planReminders([plane], [annual, early], '2026-01-01');
  assert.deepEqual(plan.map((p) => p.itemId), ['i3', 'i1']);
});
