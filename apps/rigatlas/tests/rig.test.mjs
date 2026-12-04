import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addMonths, assertDateKey, checkMeterOrder, currentMeter, daysBetween, describeMeterConflict, drumDigits, formatMoney,
  formatWhole, fromDateKey, gridRef, makeComponent, makeEntry, makeReading, makeRig, meterObservations, newId,
  parseMoney, parseWhole,
} from '../src/domain/rig.ts';
import { describePlan, headline, meterLine, summarizeRig, timeLine } from '../src/domain/due.ts';
import {
  canChangeDistanceUnit, checklistFor, checklistProgress, csvCell, makeBackup, makeChecklistItem, nextPosition,
  parseBackup, STARTER_ITEMS, starterItems, toCSV,
} from '../src/domain/records.ts';

const rig = makeRig({ id: 'r1', name: 'Big Blue', kind: 'classA', distanceUnit: 'mi', notes: '' });
const van = makeRig({ id: 'r2', name: 'Weekend van', kind: 'camperVan', distanceUnit: 'km', notes: '' });
const comp = (id, extra = {}) => makeComponent({
  id, rigId: 'r1', name: id, kind: 'other', intervalMonths: null, intervalDistance: null, intervalHours: null,
  hourMeter: 'generator', manualRef: '', notes: '', ...extra,
});
const entry = (id, componentId, date, extra = {}) => makeEntry({
  id, componentId, date, odometer: null, hours: null, performer: 'diy', shop: '', costMinor: null, manualRef: '', note: '', ...extra,
});
const reading = (id, meter, date, value, rigId = 'r1') => makeReading({ id, rigId, meter, date, value });

test('date keys reject impossible dates; month math clamps; DST-safe day counts', () => {
  assert.throws(() => assertDateKey('2027-02-29'), RangeError);
  assert.throws(() => assertDateKey('2026-1-01'), RangeError);
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2027-11-30', 3), '2028-02-29');
  assert.equal(addMonths('2026-12-04', 12), '2027-12-04');
  // US and EU DST transitions
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-10-24', '2026-10-26'), 2);
  assert.equal(daysBetween('2026-12-31', '2026-12-01'), -30);
  assert.equal(fromDateKey('2026-03-08').getDate(), 8);
});

test('strict money and whole-number parsing', () => {
  assert.equal(parseMoney(''), null);
  assert.equal(parseMoney('350'), 35000);
  assert.equal(parseMoney('1,250.5'), 125050);
  assert.equal(parseMoney('0.07'), 7);
  for (const bad of ['-5', '1.234', '12,34', 'abc', '1e3', '$5', '1,,000']) assert.throws(() => parseMoney(bad), RangeError, bad);
  assert.equal(formatMoney(125050), '1,250.50');
  assert.equal(parseWhole('45,200', 'Odometer', 9_999_999), 45200);
  assert.equal(parseWhole(' ', 'Odometer', 10), null);
  for (const bad of ['45.2', '-1', '4,52', '1e5', '0x10']) assert.throws(() => parseWhole(bad, 'Odometer', 9_999_999), RangeError, bad);
  assert.throws(() => parseWhole('10000000', 'Odometer', 9_999_999), /too large/);
  assert.equal(formatWhole(1234567), '1,234,567');
});

test('validation trims, bounds and rejects bad input', () => {
  assert.throws(() => makeRig({ ...rig, name: '  ' }), RangeError);
  assert.throws(() => makeRig({ ...rig, kind: 'boat' }), RangeError);
  assert.throws(() => makeRig({ ...rig, distanceUnit: 'nm' }), RangeError);
  assert.throws(() => comp('c', { intervalMonths: 0 }), RangeError);
  assert.throws(() => comp('c', { intervalDistance: 1.5 }), RangeError);
  assert.throws(() => comp('c', { hourMeter: 'odometer' }), RangeError);
  assert.throws(() => entry('e', 'c', '2026-01-01', { costMinor: -1 }), RangeError);
  assert.throws(() => entry('e', 'c', '2026-01-01', { odometer: 10_000_000 }), RangeError);
  assert.throws(() => entry('e', 'c', '2026-01-01', { performer: 'dealer' }), RangeError);
  assert.throws(() => reading('m', 'odometer', '2026-01-01', -3), RangeError);
  assert.equal(makeRig({ ...rig, name: '  Big\u0007 Blue ' }).name, 'Big Blue');
});

test('grid references, drum digits and ids', () => {
  assert.deepEqual([0, 1, 3, 4, 9].map(gridRef), ['A1', 'B1', 'D1', 'A2', 'B3']);
  assert.throws(() => gridRef(-1), RangeError);
  assert.deepEqual(drumDigits(4520), ['0', '0', '4', '5', '2', '0']);
  assert.equal(drumDigits(12345678).length, 8);
  assert.deepEqual(drumDigits(null, 3), ['–', '–', '–']);
  assert.match(newId('rig', 1, () => 0.5), /^rig_1[0-9a-z]{6}$/);
});

test('meter observations merge readings and service readings; latest date wins', () => {
  const gen = comp('gen', { kind: 'generator', hourMeter: 'generator' });
  const eng = comp('eng', { hourMeter: 'engine' });
  const readings = [reading('m1', 'odometer', '2026-05-01', 40000), reading('m2', 'odometer', '2026-08-01', 42000), reading('x', 'odometer', '2026-09-01', 1, 'r2')];
  const entries = [entry('e1', 'gen', '2026-07-01', { odometer: 41000, hours: 300 }), entry('e2', 'eng', '2026-07-02', { hours: 900 })];
  const odo = meterObservations('r1', 'odometer', readings, [gen, eng], entries);
  assert.deepEqual(odo.map((o) => o.value), [40000, 41000, 42000]);
  assert.equal(currentMeter(odo).value, 42000);
  assert.equal(currentMeter(meterObservations('r1', 'generator', readings, [gen, eng], entries)).value, 300);
  assert.equal(currentMeter(meterObservations('r1', 'engine', readings, [gen, eng], entries)).value, 900);
  assert.equal(currentMeter([]), null);
  // same-day tie takes the highest; a confirmed later-dated lower value (gauge swap) becomes current
  assert.equal(currentMeter([{ id: 'a', source: 'reading', date: '2026-01-01', value: 5 }, { id: 'b', source: 'reading', date: '2026-01-01', value: 9 }]).value, 9);
  assert.equal(currentMeter([{ id: 'a', source: 'reading', date: '2026-01-01', value: 900 }, { id: 'b', source: 'reading', date: '2026-02-01', value: 3 }]).value, 3);
});

test('meter monotonicity needs confirmation in both directions', () => {
  const obs = [
    { id: 'a', source: 'reading', date: '2026-05-01', value: 40000 },
    { id: 'b', source: 'service', date: '2026-08-01', value: 42000 },
  ];
  assert.deepEqual(checkMeterOrder({ date: '2026-09-01', value: 42000 }, obs), { ok: true });
  assert.deepEqual(checkMeterOrder({ date: '2026-06-01', value: 41000 }, obs), { ok: true });
  const back = checkMeterOrder({ date: '2026-09-01', value: 41999 }, obs);
  assert.equal(back.ok, false);
  assert.equal(back.direction, 'below-earlier');
  assert.equal(back.conflict.id, 'b');
  assert.match(describeMeterConflict(back, 'odometer', 'mi'), /backwards.*service entry on 2026-08-01.*42,000 mi/);
  const sameDay = checkMeterOrder({ date: '2026-05-01', value: 39000 }, obs);
  assert.equal(sameDay.direction, 'below-earlier');
  const above = checkMeterOrder({ date: '2026-06-01', value: 43000 }, obs);
  assert.equal(above.direction, 'above-later');
  // editing the record itself is not a conflict with itself
  assert.deepEqual(checkMeterOrder({ date: '2026-08-01', value: 41500 }, obs, 'b'), { ok: true });
  assert.equal(describeMeterConflict({ ok: true }, 'odometer', 'mi'), null);
});

test('time line: due date, soon window and wording', () => {
  const last = entry('e', 'c', '2026-01-15');
  assert.equal(timeLine(12, last, '2026-12-04').status, 'ok');
  assert.equal(timeLine(12, last, '2026-12-16').status, 'soon');
  const due = timeLine(12, last, '2027-01-15');
  assert.equal(due.status, 'soon');
  assert.match(due.text, /due today/);
  const over = timeLine(12, last, '2027-01-16');
  assert.equal(over.status, 'overdue');
  assert.match(over.text, /overdue by 1 day$/);
  assert.equal(timeLine(12, null, '2026-12-04').status, 'unscheduled');
});

test('meter line: due at, to go, past due, missing baseline', () => {
  const ok = meterLine('distance', 5000, 40000, 42000, 'mi', true);
  assert.equal(ok.dueAt, 45000);
  assert.equal(ok.remaining, 3000);
  assert.equal(ok.status, 'ok');
  assert.match(ok.text, /At 45,000 mi · 3,000 mi to go/);
  assert.equal(meterLine('distance', 5000, 40000, 44500, 'mi', true).status, 'soon');
  assert.equal(meterLine('distance', 5000, 40000, 45000, 'mi', true).status, 'soon');
  const past = meterLine('distance', 5000, 40000, 45001, 'mi', true);
  assert.equal(past.status, 'overdue');
  assert.match(past.text, /1 mi past due/);
  assert.equal(meterLine('hours', 100, null, 50, 'gen hrs', true).status, 'unscheduled');
  assert.match(meterLine('hours', 100, null, 50, 'gen hrs', true).text, /no hour meter reading/);
  assert.match(meterLine('hours', 100, null, null, 'gen hrs', false).text, /log a service/);
  // tiny intervals still have a one-unit soon window
  assert.equal(meterLine('hours', 5, 10, 14, 'gen hrs', true).status, 'soon');
});

test('whichever comes first: hours trigger beats a distant date', () => {
  const gen = comp('gen', { kind: 'generator', intervalMonths: 12, intervalHours: 150, hourMeter: 'generator' });
  const roof = comp('roof', { kind: 'roof', intervalMonths: 6 });
  const tires = comp('tires', { kind: 'tires', intervalDistance: 5000 });
  const none = comp('none');
  const entries = [
    entry('e1', 'gen', '2026-10-01', { hours: 400 }),
    entry('e2', 'roof', '2026-03-01'),
    entry('e3', 'tires', '2026-06-01', { odometer: 40000 }),
  ];
  const readings = [reading('m1', 'generator', '2026-11-30', 560), reading('m2', 'odometer', '2026-11-30', 43000)];
  const list = summarizeRig(rig, [none, tires, roof, gen], entries, readings, '2026-12-04');
  // both overdue: the one further past its interval (roof, ~half an interval) sorts first
  assert.deepEqual(list.map((s) => s.component.id), ['roof', 'gen', 'tires', 'none']);
  const [r, g, t, n] = list;
  assert.equal(g.status, 'overdue');
  assert.equal(g.trigger.dimension, 'hours');
  assert.equal(g.lines.find((l) => l.dimension === 'time').status, 'ok');
  assert.equal(r.status, 'overdue');
  assert.equal(r.trigger.dimension, 'time');
  assert.equal(t.status, 'ok');
  assert.equal(t.trigger.remaining, 2000);
  assert.equal(n.status, 'unscheduled');
  assert.equal(headline(n), 'No interval set');
  assert.match(headline(g), /past due/);
});

test('summaries ignore other rigs and total spend in integer cents', () => {
  const a = comp('a', { intervalMonths: 12 });
  const other = makeComponent({ ...comp('b'), rigId: 'r2' });
  const entries = [entry('e1', 'a', '2026-01-01', { costMinor: 12050 }), entry('e2', 'a', '2026-06-01', { costMinor: 9950 }), entry('e3', 'b', '2026-06-01', { costMinor: 1 })];
  const [s] = summarizeRig(rig, [a, other], entries, [], '2026-12-04');
  assert.equal(s.spentMinor, 22000);
  assert.equal(s.entryCount, 2);
  assert.equal(s.last.id, 'e2');
  assert.equal(summarizeRig(rig, [a, other], entries, [], '2026-12-04').length, 1);
});

test('plan wording always attributes intervals to the owner', () => {
  assert.equal(describePlan(comp('x'), 'mi'), 'No interval set');
  assert.equal(describePlan(comp('x', { intervalMonths: 12 }), 'mi'), 'Every 12 months (your setting)');
  assert.equal(
    describePlan(comp('x', { intervalMonths: 12, intervalDistance: 5000, intervalHours: 150 }), 'km'),
    'Every 12 months or 5,000 km or 150 generator hours, whichever comes first (your settings)',
  );
});

test('distance unit locks once distance data exists', () => {
  assert.equal(canChangeDistanceUnit('r1', [comp('a')], [], []), true);
  assert.equal(canChangeDistanceUnit('r1', [comp('a', { intervalDistance: 100 })], [], []), false);
  assert.equal(canChangeDistanceUnit('r1', [comp('a')], [entry('e', 'a', '2026-01-01', { odometer: 5 })], []), false);
  assert.equal(canChangeDistanceUnit('r1', [comp('a')], [], [reading('m', 'odometer', '2026-01-01', 5)]), false);
  assert.equal(canChangeDistanceUnit('r1', [comp('a')], [], [reading('m', 'generator', '2026-01-01', 5)]), true);
  assert.equal(canChangeDistanceUnit('r1', [comp('a')], [], [reading('m', 'odometer', '2026-01-01', 5, 'r2')]), true);
});

test('checklists: editable starters, ordering and progress', () => {
  let n = 0;
  const items = starterItems('r1', 'winterize', 0, () => `i${n++}`);
  assert.equal(items.length, STARTER_ITEMS.winterize.length);
  assert.ok(items.every((i) => !i.done && i.season === 'winterize'));
  const extra = makeChecklistItem({ id: 'z', rigId: 'r1', season: 'winterize', text: ' Park on level ground ', done: true, position: nextPosition(items) });
  assert.equal(extra.text, 'Park on level ground');
  const list = checklistFor([extra, ...items, { ...extra, id: 'other', rigId: 'r2' }], 'r1', 'winterize');
  assert.equal(list.at(-1).id, 'z');
  assert.deepEqual(checklistProgress(list), { done: 1, total: items.length + 1 });
  assert.throws(() => makeChecklistItem({ ...extra, text: '' }), RangeError);
  assert.throws(() => makeChecklistItem({ ...extra, season: 'summer' }), RangeError);
});

test('CSV escapes quotes and neutralises spreadsheet formulas', () => {
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(csvCell('-2'), "'-2");
  assert.equal(csvCell('@x'), "'@x");
  assert.equal(csvCell('plain'), 'plain');
  const csv = toCSV([rig], [comp('gen', { kind: 'generator' })], [
    entry('e1', 'gen', '2026-01-01', { shop: '=HYPERLINK("x")', note: 'a, "b"', hours: 12, odometer: 40100, costMinor: 1999, performer: 'shop' }),
    entry('orphan', 'missing', '2026-01-01'),
  ]);
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[1].includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(lines[1].includes('"a, ""b"""'));
  assert.ok(lines[1].includes('40100,mi,12,Generator hours,Shop'));
  assert.ok(lines[1].includes('19.99'));
});

test('backup round-trips and rejects broken links, duplicates, bad fields and foreign files', () => {
  const records = {
    rigs: [rig, van],
    components: [comp('gen', { intervalHours: 150 })],
    entries: [entry('e1', 'gen', '2026-01-01', { costMinor: 500, hours: 10 })],
    readings: [reading('m1', 'odometer', '2026-02-01', 41000)],
    checklist: [makeChecklistItem({ id: 'k1', rigId: 'r2', season: 'dewinterize', text: 'Check tires', done: false, position: 0 })],
  };
  const json = JSON.stringify(makeBackup(records, new Date('2026-12-04T00:00:00Z')));
  const restored = parseBackup(json);
  for (const key of Object.keys(records)) assert.deepEqual(restored[key], records[key], key);
  assert.equal(restored.exportedAt, '2026-12-04T00:00:00.000Z');

  const mutate = (fn) => { const b = JSON.parse(json); fn(b); return JSON.stringify(b); };
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].componentId = 'nope'; })), /missing component/);
  assert.throws(() => parseBackup(mutate((b) => { b.components[0].rigId = 'nope'; })), /missing rig/);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[0].rigId = 'nope'; })), /missing rig/);
  assert.throws(() => parseBackup(mutate((b) => { b.checklist[0].rigId = 'nope'; })), /missing rig/);
  assert.throws(() => parseBackup(mutate((b) => { b.rigs.push(b.rigs[0]); })), /duplicate rigs/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries.push(b.entries[0]); })), /duplicate service/);
  assert.throws(() => parseBackup(mutate((b) => { b.readings.push(b.readings[0]); })), /duplicate meter/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].costMinor = 1.5; })), /Cost/);
  assert.throws(() => parseBackup(mutate((b) => { b.entries[0].costMinor = '500'; })), /not a number/);
  assert.throws(() => parseBackup(mutate((b) => { b.readings[0].value = -1; })), /out of range/);
  assert.throws(() => parseBackup(mutate((b) => { b.checklist[0].done = 'yes'; })), /done/);
  assert.throws(() => parseBackup(mutate((b) => { delete b.readings; })), /incomplete/);
  assert.throws(() => parseBackup(mutate((b) => { b.rigs[0].kind = 'yacht'; })), /rig type/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 0; })), /not supported/);
  assert.throws(() => parseBackup('{"format":"acrefolio-backup","version":1}'), /not a RigAtlas backup/);
  assert.throws(() => parseBackup('[]'), /not valid/);
  assert.throws(() => parseBackup('not json'), /not a RigAtlas backup/);
});
