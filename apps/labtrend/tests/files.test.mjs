import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { fullData, hba1c, res } from './fixtures.mjs';

test('csv cells guard against formula injection and quote special characters', () => {
  assert.equal(d.csvCell('=1+1'), "'=1+1");
  assert.equal(d.csvCell('+1'), "'+1");
  assert.equal(d.csvCell('-1'), "'-1");
  assert.equal(d.csvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(d.csvCell('\tx'), "'\tx");
  assert.equal(d.csvCell('\rx'), "\"'\rx\"");
  assert.equal(d.csvCell('plain'), 'plain');
  assert.equal(d.csvCell('a,b'), '"a,b"');
  assert.equal(d.csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(d.csvCell('line\nbreak'), '"line\nbreak"');
});

test('csv export has results with exact values, bands and changes, then medication events', () => {
  const rows = d.toCSV(fullData()).trim().split('\r\n');
  assert.equal(rows[0], d.CSV_HEADER.join(','));
  assert.equal(rows[1], 'Result,Ana,HbA1c,2026-01-10,5.7,%,4.0,5.7,Within your range,,,Lab A,');
  assert.equal(rows[2], "Result,Ana,HbA1c,2026-04-02,5.4,%,4.0,5.7,Within your range,-0.3,-5.26,,'=cmd");
  assert.equal(rows[3], 'Result,Ana,LDL,2026-04-02,110,mg/dL,,,No range entered,,,,');
  assert.equal(rows[4], 'Medication started,Ana,Metformin,2026-01-05,500,mg,,,,,,,Morning');
  assert.equal(rows[5], 'Medication dose changed,Ana,Metformin,2026-03-01,1000,mg,,,,,,,Morning');
  assert.equal(rows.length, 6);
});

test('csv uses Me for an unnamed person and keeps people apart', () => {
  const data = fullData();
  const second = { id: 'p2', name: '' };
  const csv = d.toCSV({
    ...data, persons: [...data.persons, second], tests: [...data.tests, { ...hba1c, id: 't9', personId: 'p2' }], results: [...data.results, res('r9', 't9', '2026-02-02', 60)],
  });
  assert.ok(csv.includes('Result,Me,HbA1c,2026-02-02,6.0'));
});

test('backup round trip keeps every record', () => {
  const data = fullData();
  const back = d.parseBackup(JSON.stringify(d.makeBackup(data, new Date('2026-12-05T10:00:00Z'))));
  assert.equal(back.format, 'labtrend-backup');
  assert.equal(back.exportedAt, '2026-12-05T10:00:00.000Z');
  for (const key of ['settings', 'persons', 'tests', 'results', 'medications']) assert.deepEqual(back[key], data[key]);
});

const backupOf = (mutate) => {
  const copy = JSON.parse(JSON.stringify(d.makeBackup(fullData(), new Date())));
  mutate(copy);
  return JSON.stringify(copy);
};

test('restore rejects files that are not a LabTrend backup', () => {
  assert.throws(() => d.parseBackup('not json'), /not a LabTrend backup/);
  assert.throws(() => d.parseBackup('[]'), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.format = 'other'; })), /not a LabTrend backup/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.version = 2; })), /different version/);
  assert.throws(() => d.parseBackup('x'.repeat(d.MAX_BACKUP_CHARS + 1)), /too large/);
});

test('restore validates the whole collection and its foreign keys', () => {
  assert.throws(() => d.parseBackup(backupOf((b) => { b.persons = []; })), /no person/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.tests[0].personId = 'nobody'; })), /missing person/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.results[0].testId = 'nothing'; })), /missing test/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.medications[0].personId = 'nobody'; })), /missing person/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.results[1].id = b.results[0].id; })), /duplicate result ids/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.tests[1].id = b.tests[0].id; })), /duplicate test ids/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.medications[0].doses[1].id = 'd1'; })), /duplicate dose ids/);
});

test('restore rejects malformed records instead of repairing them', () => {
  assert.throws(() => d.parseBackup(backupOf((b) => { b.results[0].mantissa = -1; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.results[0].mantissa = 1.5; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.results[0].date = '2026-13-01'; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.tests[0].decimals = 4; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.tests[0].low = 90; })), /above the high/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.results[0].mantissa = '57'; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.medications[0].doses[0].date = '2026-01-06'; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.settings.span = '10y'; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { delete b.medications; })), /incomplete/);
});

test('restore enforces a size cap on the number of results', () => {
  const rows = Array.from({ length: d.MAX_RESULTS + 1 }, (_, i) => res(`r${i}`, 't1', '2026-01-01', 1));
  const text = JSON.stringify({ ...d.makeBackup(fullData(), new Date()), results: rows });
  assert.throws(() => d.parseBackup(text), /too many results/);
});

test('field validation: text length, control characters and ids', () => {
  assert.throws(() => d.makeTest({ ...hba1c, name: 'x'.repeat(41) }), /too long/);
  assert.throws(() => d.makeTest({ ...hba1c, name: 'a\u0000b' }), /cannot be stored/);
  assert.throws(() => d.makeTest({ ...hba1c, name: '' }), /required/);
  assert.throws(() => d.makeResult(res('r1', 't1', '2026-01-01', 5, { note: 'x'.repeat(201) })), /too long/);
  assert.throws(() => d.makeResult(res('bad id', 't1', '2026-01-01', 5)), RangeError);
  assert.throws(() => d.makePerson({ id: 'p', name: 'x'.repeat(31) }), /too long/);
  assert.equal(d.makePerson({ id: 'p', name: '  Ana ' }).name, 'Ana');
  assert.equal(d.makePerson({ id: 'p', name: '' }).name, '');
});

test('new ids are unique and safe to store', () => {
  const ids = new Set(Array.from({ length: 200 }, () => d.newId('r')));
  assert.equal(ids.size, 200);
  for (const id of ids) assert.equal(d.cleanId(id), id);
});

test('csv keeps negative changes numeric but still guards typed text', () => {
  const csv = d.toCSV(fullData());
  assert.ok(csv.includes(',-0.3,-5.26,'));
  const evil = fullData();
  evil.results = [res('r1', 't1', '2026-01-10', 57, { lab: '-1+1', note: '@x' })];
  const out = d.toCSV(evil);
  assert.ok(out.includes("'-1+1,'@x"));
});

test('restore requires low, high and endDate keys; only an explicit null means none', () => {
  assert.throws(() => d.parseBackup(backupOf((b) => { delete b.medications[0].endDate; })), /endDate is missing/);
  assert.throws(() => d.parseBackup(backupOf((b) => { delete b.tests[0].low; })), /low is missing/);
  assert.throws(() => d.parseBackup(backupOf((b) => { delete b.tests[1].high; })), /high is missing/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.medications[0].endDate = undefined; delete b.medications[0].endDate; })), RangeError);
  const ok = d.parseBackup(backupOf((b) => { b.medications[0].endDate = null; b.tests[1].low = null; }));
  assert.equal(ok.medications[0].endDate, null);
});
