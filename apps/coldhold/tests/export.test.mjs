import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBackup, parseBackup } from '../src/domain/backup.ts';
import { makeItem, makeTick } from '../src/domain/checklist.ts';
import { makeActionOption, STARTER_ACTIONS } from '../src/domain/corrective.ts';
import { csvCell, CSV_HEADER, readingsToCSV } from '../src/domain/csv.ts';
import { buildTextSummary, groupByDay, recheckIndex, withoutRecheck } from '../src/domain/log.ts';
import { buildReading } from '../src/domain/readings.ts';
import { makeUnit } from '../src/domain/units.ts';

const at = (d, h, m) => new Date(2026, 11, d, h, m).getTime();
const cooler = makeUnit({ id: 'u1', name: 'Walk-in cooler', kind: 'cold', minTenths: null, maxTenths: 50, intervalHours: 4 });
const freezer = makeUnit({ id: 'u2', name: 'Freezer', kind: 'cold', minTenths: null, maxTenths: -180, intervalHours: 4 });
const hot = makeUnit({ id: 'u3', name: 'Hot holding', kind: 'hot', minTenths: 570, maxTenths: null, intervalHours: 2 });
const mk = (id, unit, tenths, now, extra = {}) => buildReading({ id, unit, tenths, initials: 'jd', now, ...extra });

const r1 = mk('r1', cooler, 38, at(5, 8, 5));
const r2 = mk('r2', cooler, 60, at(5, 9, 0), { action: 'Moved food to another unit', note: 'Door left open' });
const r3 = mk('r3', cooler, 45, at(5, 9, 32), { recheckOf: 'r2' });
const r4 = mk('r4', freezer, -200, at(4, 22, 0));
const r5 = mk('r5', hot, 500, at(5, 11, 0), { action: 'Reheated', note: '=HYPERLINK("http://example.com")' });
const readings = [r1, r2, r3, r4, r5];
const units = [cooler, freezer, hot];
const items = [makeItem({ id: 'i1', name: 'Walk through every unit', phase: 'opening' })];
const ticks = [makeTick({ id: 't1', itemId: 'i1', date: '2026-12-05', doneAt: at(5, 7, 45), initials: 'ab' })];
const actions = STARTER_ACTIONS.map((label, i) => makeActionOption({ id: `a${i}`, label }));
const data = { units, actions, readings, items, ticks };

test('csv text cells neutralise spreadsheet formulas and quote specials', () => {
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell('+SUM(A1)'), "'+SUM(A1)");
  assert.equal(csvCell('-2'), "'-2");
  assert.equal(csvCell('@cmd'), "'@cmd");
  assert.equal(csvCell('\tx'), "'\tx");
  assert.equal(csvCell('\rx'), `"'\rx"`);
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell('=A,B'), `"'=A,B"`);
});

test('readings csv has one row per reading, oldest first, with both scales and the stored band', () => {
  const lines = readingsToCSV(units, readings).trimEnd().split('\r\n');
  assert.equal(lines[0], CSV_HEADER.join(','));
  assert.equal(lines.length, 6);
  assert.ok(lines[1].startsWith('2026-12-04,22:00,Freezer,Cold,-20.0,-4.0,,-18.0,In range,,'), lines[1]);
  assert.ok(lines[2].startsWith('2026-12-05,08:05,Walk-in cooler,Cold,3.8,38.8,,5.0,In range,,'), lines[2]);
  assert.ok(lines[3].includes(',6.0,42.8,,5.0,Too warm,Moved food to another unit,Door left open,JD,'), lines[3]);
  assert.ok(lines[4].includes(',4.5,40.1,,5.0,In range,,,JD,2026-12-05 09:00'), lines[4]);
  assert.ok(lines[5].includes(',50.0,122.0,57.0,,Too cold,Reheated,"\'=HYPERLINK(""http://example.com"")",JD,'), lines[5]);
});

test('negative temperatures stay numeric in csv, only text is guarded', () => {
  const csv = readingsToCSV(units, readings);
  assert.ok(csv.includes(',-20.0,-4.0,'));
  assert.ok(!csv.includes("'-20.0"));
  const risky = makeUnit({ id: 'u9', name: '=cmd|calc', kind: 'cold', minTenths: null, maxTenths: 50, intervalHours: 4 });
  const row = readingsToCSV([risky], [mk('x', risky, 10, at(5, 8, 0))]).split('\r\n')[1];
  assert.ok(row.includes(",'=cmd|calc,"), row);
});

test('days group newest first and recheck links resolve', () => {
  const days = groupByDay(readings, ticks);
  assert.deepEqual(days.map((d) => d.date), ['2026-12-05', '2026-12-04']);
  assert.deepEqual(days[0].readings.map((r) => r.id), ['r5', 'r3', 'r2', 'r1']);
  assert.equal(days[0].outCount, 2);
  assert.equal(days[0].ticks.length, 1);
  assert.equal(days[1].outCount, 0);
  assert.equal(recheckIndex(readings).get('r2').id, 'r3');
  assert.deepEqual(withoutRecheck(readings).map((r) => r.id), ['r5']);
});

test('text summary lists readings, actions, rechecks and totals without claims', () => {
  const text = buildTextSummary({ from: '2026-12-05', to: '2026-12-05', units, readings, ticks, items, scale: 'F' });
  assert.ok(text.startsWith('ColdHold log 2026-12-05 to 2026-12-05\n'));
  assert.ok(text.includes('08:05  Walk-in cooler  38.8°F  In range  JD'));
  assert.ok(text.includes('09:00  Walk-in cooler  42.8°F  Too warm  JD  (limits: max 41.0°F)'));
  assert.ok(text.includes('Action: Moved food to another unit. Note: Door left open'));
  assert.ok(text.includes('Recheck 09:32: 40.1°F, In range'));
  assert.ok(text.includes('11:00  Hot holding  122.0°F  Too cold  JD  (limits: min 134.6°F)'));
  assert.ok(text.includes('No recheck logged'));
  assert.ok(text.includes('07:45  Task done: Walk through every unit  AB'));
  assert.ok(text.endsWith('Totals: 4 readings, 2 out of range, 1 out of range with no recheck logged.'));
  assert.ok(!text.includes('2026-12-04'));
  assert.ok(text.includes('not an official record'));
});

test('backup round trip keeps every collection', () => {
  const backup = makeBackup(data, new Date(Date.UTC(2026, 11, 5)));
  const back = parseBackup(JSON.stringify(backup));
  assert.deepEqual(back.units, units);
  assert.deepEqual(back.readings, readings);
  assert.deepEqual(back.items, items);
  assert.deepEqual(back.ticks, ticks);
  assert.deepEqual(back.actions, actions);
  assert.equal(back.exportedAt, '2026-12-05T00:00:00.000Z');
});

const reject = (mutate, pattern) => {
  const doc = JSON.parse(JSON.stringify(makeBackup(data, new Date())));
  mutate(doc);
  assert.throws(() => parseBackup(JSON.stringify(doc)), pattern);
};

test('backup parsing rejects bad files before anything is written', () => {
  assert.throws(() => parseBackup('not json'), /not a ColdHold backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  reject((d) => { d.format = 'other'; }, /not a ColdHold backup/);
  reject((d) => { d.version = 2; }, /newer version/);
  reject((d) => { d.version = 0; }, /not supported/);
  reject((d) => { delete d.ticks; }, /incomplete/);
  reject((d) => { d.units[0].kind = 'warm'; }, /unknown unit kind/);
  reject((d) => { d.units[0].minTenths = 100; }, /minimum cannot be above/);
  reject((d) => { d.units.push({ ...d.units[0] }); }, /duplicate units/);
  reject((d) => { d.readings[1].action = ''; }, /corrective action/);
  reject((d) => { d.readings[0].status = 'high'; }, /does not match/);
  reject((d) => { d.readings[0].tenths = 'warm'; }, /not a number/);
  reject((d) => { d.readings[0].unitId = 'ghost'; }, /missing unit/);
  reject((d) => { d.readings.push({ ...d.readings[0] }); }, /duplicate readings/);
  reject((d) => { d.readings[2].recheckOf = 'ghost'; }, /missing reading/);
  reject((d) => { d.readings[2].recheckOf = 'r1'; }, /in-range reading/);
  reject((d) => { d.readings[2].recheckOf = 'r5'; }, /another unit/);
  reject((d) => { d.readings[2].takenAt = d.readings[1].takenAt - 1; }, /dated before/);
  reject((d) => { d.ticks[0].itemId = 'ghost'; }, /missing task/);
  reject((d) => { d.ticks.push({ ...d.ticks[0], id: 'other' }); }, /same day/);
  reject((d) => { d.ticks[0].date = '2026-02-30'; }, /does not exist/);
  reject((d) => { d.items[0].phase = 'noon'; }, /unknown task phase/);
  reject((d) => { d.actions[0].label = ' '; }, /Action is required/);
});
