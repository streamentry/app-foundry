import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addMonths, assertDateKey, daysBetween, describeBackup, describeDue, dueStatus, formatMoney, isDueOverrideSatisfied,
  makeBackup, makeEntry, makeSystem, newId, nextDue, parseBackup, parseMoney, summarize, toCSV,
} from '../src/domain/property.ts';

const septic = makeSystem({ id: 's1', name: 'Back field tank', kind: 'septic', intervalMonths: 36, dueOverride: null, notes: '' });
const well = makeSystem({ id: 's2', name: 'Well pump', kind: 'well', intervalMonths: 12, dueOverride: null, notes: '' });
const entry = (id, systemId, date, extra = {}) =>
  makeEntry({ id, systemId, date, work: 'pumped', contractor: '', costMinor: null, note: '', ...extra });

test('date keys reject impossible dates; month math clamps', () => {
  assert.throws(() => assertDateKey('2027-02-29'), RangeError);
  assert.throws(() => assertDateKey('2026-1-01'), RangeError);
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2027-11-30', 3), '2028-02-29');
  assert.equal(addMonths('2026-12-04', 36), '2029-12-04');
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-12-31', '2026-12-01'), -30);
});

test('next due: override beats interval; no history means unscheduled', () => {
  const entries = [entry('e1', 's1', '2024-05-10'), entry('e2', 's1', '2025-06-01')];
  assert.equal(nextDue(septic, entries), '2028-06-01');
  assert.equal(nextDue({ ...septic, dueOverride: '2026-12-20' }, entries), '2026-12-20');
  assert.equal(nextDue(well, entries), null);
  assert.equal(nextDue({ ...septic, intervalMonths: null }, entries), null);
});

test('a set date is satisfied by a service on or after it', () => {
  const dated = { ...septic, dueOverride: '2026-06-01' };
  const onDate = [entry('e1', 's1', '2026-06-01')];
  const after = [entry('e1', 's1', '2026-07-15')];
  const day = [entry('e1', 's1', '2026-06-02')];
  const before = [entry('e1', 's1', '2026-05-31')];
  assert.equal(nextDue(dated, onDate), '2029-06-01');
  assert.equal(nextDue(dated, after), '2029-07-15');
  assert.equal(nextDue({ ...dated, intervalMonths: null }, day), null);
  assert.equal(nextDue(dated, before), '2026-06-01');
  assert.equal(isDueOverrideSatisfied(dated, onDate), true);
  assert.equal(isDueOverrideSatisfied(dated, after), true);
  assert.equal(isDueOverrideSatisfied({ ...dated, intervalMonths: null }, day), true);
  assert.equal(isDueOverrideSatisfied(dated, before), false);
  assert.equal(isDueOverrideSatisfied(dated, []), false);
  assert.equal(isDueOverrideSatisfied(septic, onDate), false);
});

test('describeBackup counts and dates a backup', () => {
  const sys = [septic, well, { ...septic, id: 's3' }];
  const ents = Array.from({ length: 12 }, (_, i) => entry(`e${i}`, 's1', '2026-01-01'));
  assert.equal(describeBackup({ systems: sys, entries: ents, exportedAt: '2026-12-01T09:30:00.000Z' }),
    '3 systems and 12 services, saved 2026-12-01');
  assert.equal(describeBackup({ systems: [septic], entries: [entry('e1', 's1', '2026-01-01')], exportedAt: '2026-12-01T00:00:00.000Z' }),
    '1 system and 1 service, saved 2026-12-01');
  assert.equal(describeBackup({ systems: [], entries: [], exportedAt: '' }), '0 systems and 0 services');
  assert.equal(describeBackup({ systems: [septic], entries: [], exportedAt: 'yesterday' }), '1 system and 0 services');
});

test('due status boundaries and wording', () => {
  assert.equal(dueStatus('2026-12-03', '2026-12-04'), 'overdue');
  assert.equal(dueStatus('2026-12-04', '2026-12-04'), 'soon');
  assert.equal(dueStatus('2027-01-03', '2026-12-04'), 'soon');
  assert.equal(dueStatus('2027-01-04', '2026-12-04'), 'scheduled');
  assert.equal(dueStatus(null, '2026-12-04'), 'unscheduled');
  assert.equal(describeDue({ status: 'overdue', daysUntilDue: -1 }), 'Overdue by 1 day');
  assert.equal(describeDue({ status: 'soon', daysUntilDue: 0 }), 'Due today');
});

test('summaries put overdue first and total costs in integer cents', () => {
  const entries = [
    entry('e1', 's2', '2025-01-01', { costMinor: 12050 }),
    entry('e2', 's2', '2025-06-01', { costMinor: 9950 }),
    entry('e3', 's1', '2026-01-01'),
  ];
  const [first, second] = summarize([septic, well], entries, '2026-12-04');
  assert.equal(first.system.id, 's2');
  assert.equal(first.status, 'overdue');
  assert.equal(first.spentMinor, 22000);
  assert.equal(second.entryCount, 1);
});

test('strict money parsing', () => {
  assert.equal(parseMoney(''), null);
  assert.equal(parseMoney('350'), 35000);
  assert.equal(parseMoney('1,250.5'), 125050);
  assert.equal(parseMoney('0.07'), 7);
  for (const bad of ['-5', '1.234', '12,34', 'abc', '1e3', '$5']) assert.throws(() => parseMoney(bad), RangeError, bad);
  assert.equal(formatMoney(125050), '1,250.50');
});

test('validation trims, bounds and rejects bad input', () => {
  assert.throws(() => makeSystem({ ...septic, name: '   ' }), RangeError);
  assert.throws(() => makeSystem({ ...septic, intervalMonths: 0 }), RangeError);
  assert.throws(() => makeSystem({ ...septic, kind: 'pool' }), RangeError);
  assert.throws(() => makeEntry({ ...entry('x', 's1', '2026-01-01'), costMinor: -1 }), RangeError);
  assert.equal(makeSystem({ ...septic, name: '  Tank  ' }).name, 'Tank');
});

test('CSV escapes quotes and neutralises spreadsheet formulas', () => {
  const csv = toCSV([septic], [entry('e1', 's1', '2026-01-01', { contractor: '=HYPERLINK("x")', note: 'a, "b"' })]);
  const line = csv.split('\r\n')[1];
  assert.ok(line.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(line.includes('"a, ""b"""'));
});

test('backup round-trips and rejects broken links, duplicates and foreign files', () => {
  const entries = [entry('e1', 's1', '2026-01-01', { costMinor: 500 })];
  const json = JSON.stringify(makeBackup([septic, well], entries, new Date('2026-12-04T00:00:00Z')));
  const restored = parseBackup(json);
  assert.deepEqual(restored.systems, [septic, well]);
  assert.deepEqual(restored.entries, entries);
  const orphan = JSON.parse(json); orphan.entries[0].systemId = 'nope';
  assert.throws(() => parseBackup(JSON.stringify(orphan)), /missing system/);
  const dup = JSON.parse(json); dup.systems.push(dup.systems[0]);
  assert.throws(() => parseBackup(JSON.stringify(dup)), /duplicate/);
  assert.throws(() => parseBackup('{"format":"other"}'), /not an Acrefolio backup/);
  assert.throws(() => parseBackup('not json'), /not an Acrefolio backup/);
  const future = JSON.parse(json); future.version = 2;
  assert.throws(() => parseBackup(JSON.stringify(future)), /newer version/);
});

test('ids are prefixed and unique-ish', () => {
  assert.match(newId('sys', 1, () => 0.5), /^sys_1[0-9a-z]{6}$/);
});
