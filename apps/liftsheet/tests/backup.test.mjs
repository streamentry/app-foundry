import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BACKUP_FORMAT, BACKUP_VERSION, createInspection, CSV_HEADER, csvCell, decideLine, deleteInspection, esc, estimateHtml, inspectionReportHtml,
  makeBackup, parseBackup, setGrade, toCSV,
} from '../src/domain/index.ts';
import { feeLine, fresh, laborLine, partLine, record, settings, TODAY, vehicleFields } from './helpers.mjs';

function world() {
  const a = fresh(1, { taxBps: 825 }, 'ins1');
  const items = a.items.map((it, n) => (n === 0 ? setGrade(it, 'fix', []) : n === 1 ? setGrade(it, 'watch', []) : it));
  const b = createInspection(a.nextNumber, vehicleFields({ make: 'Ford', model: 'F-150', vin: '1M8GDM9AXKP042788' }), settings, TODAY, 'ins2');
  const gone = createInspection(b.nextNumber, vehicleFields(), settings, TODAY, 'ins3');
  const lines = [decideLine(laborLine(), 'approved', record({ method: 'text', note: 'Replied "yes"' })), partLine(), feeLine()];
  return {
    nextNumber: gone.nextNumber, inspections: [a.inspection, b.inspection], items: [...items, ...b.items], lines,
    tombstones: [deleteInspection(gone.inspection, TODAY)],
  };
}

const make = (w = world()) => makeBackup(settings, w.nextNumber, w.inspections, w.items, w.lines, w.tombstones, new Date('2026-12-05T10:00:00Z'));
const json = (w) => JSON.stringify(make(w));
const mutate = (fn, w = world()) => { const b = JSON.parse(json(w)); fn(b); return JSON.stringify(b); };

test('backup round-trips exactly, including decisions, tombstones and settings', () => {
  const w = world();
  const parsed = parseBackup(json(w));
  assert.equal(parsed.format, BACKUP_FORMAT);
  assert.equal(parsed.version, BACKUP_VERSION);
  assert.deepEqual(parsed.inspections, w.inspections);
  assert.deepEqual(parsed.items, w.items);
  assert.deepEqual(parsed.lines, w.lines);
  assert.deepEqual(parsed.tombstones, w.tombstones);
  assert.deepEqual(parsed.settings, settings);
  assert.equal(parsed.nextNumber, 4);
  assert.equal(parsed.exportedAt, '2026-12-05T10:00:00.000Z');
});

test('an empty backup is valid and settings default when absent', () => {
  const b = JSON.parse(json({ nextNumber: 1, inspections: [], items: [], lines: [], tombstones: [] }));
  delete b.settings;
  const parsed = parseBackup(JSON.stringify(b));
  assert.equal(parsed.inspections.length, 0);
  assert.equal(parsed.settings.laborRateMinor, 0);
});

test('malformed files are rejected whole', () => {
  assert.throws(() => parseBackup('not json'), /not a LiftSheet backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  assert.throws(() => parseBackup('{}'), /not a LiftSheet backup/);
  assert.throws(() => parseBackup(JSON.stringify({ format: 'other', version: 1 })), /not a LiftSheet backup/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 0; })), /not supported/);
  assert.throws(() => parseBackup(mutate((b) => { delete b.lines; })), /incomplete/);
  assert.throws(() => parseBackup(mutate((b) => { b.inspections = {}; })), /incomplete/);
  assert.throws(() => parseBackup(mutate((b) => { b.nextNumber = '4'; })), /not a number/);
  assert.throws(() => parseBackup(mutate((b) => { b.nextNumber = 0; })), /counter/);
});

test('bad values inside records are rejected', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].minutes = -5; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].kind = 'magic'; })), /Line kind/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].rateMinor = 1.5; })), /Labor rate/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].record = null; })), /needs its decision record/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[1].decision = 'approved'; })), /needs its decision record/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].record.date = 'soon'; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.items[0].grade = 'great'; })), /Grade/);
  assert.throws(() => parseBackup(mutate((b) => { b.items[0].glyph = 'rocket'; })), /Pictogram/);
  assert.throws(() => parseBackup(mutate((b) => { b.inspections[0].status = 'archived'; })), /Status/);
  assert.throws(() => parseBackup(mutate((b) => { b.inspections[0].currency = 'DOLLARS'; })), /Currency/);
  assert.throws(() => parseBackup(mutate((b) => { b.inspections[0].taxBps = 99_999; })), /Tax rate/);
  assert.throws(() => parseBackup(mutate((b) => { b.inspections[0].customerName = 7; })), /customerName/);
  assert.throws(() => parseBackup(mutate((b) => { b.settings.laborRateMinor = -1; })), /Labor rate/);
});

test('foreign keys and links are validated across the whole collection', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.items[0].inspectionId = 'missing'; })), /missing inspection/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].inspectionId = 'missing'; })), /missing inspection/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].itemId = 'missing'; })), /missing system/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].itemId = b.items.find((i) => i.inspectionId === 'ins2').id; })), /another inspection/);
  assert.throws(() => parseBackup(mutate((b) => { b.items[0].grade = 'ok'; })), /graded OK/);
  assert.throws(() => parseBackup(mutate((b) => { b.items[0].grade = 'ungraded'; })), /graded OK or not graded/);
});

test('duplicate ids are rejected', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.inspections[1].id = 'ins1'; })), /duplicate inspections/);
  assert.throws(() => parseBackup(mutate((b) => { b.items[1].id = b.items[0].id; })), /duplicate systems/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[1].id = b.lines[0].id; })), /duplicate estimate lines/);
});

test('document numbers are never reused, even by a hand-edited file', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.nextNumber = 3; })), /reuse a number/);
  assert.throws(() => parseBackup(mutate((b) => { b.tombstones[0].number = 1; })), /also in use/);
  assert.throws(() => parseBackup(mutate((b) => { b.inspections[1].number = 1; })), /share a number/);
  assert.throws(() => parseBackup(mutate((b) => { b.tombstones.push({ ...b.tombstones[0] }); })), /twice/);
});

test('oversized backups are refused before records are read', () => {
  const huge = JSON.parse(json());
  huge.tombstones = Array.from({ length: 5_001 }, (_, i) => ({ number: i + 10, deletedOn: TODAY }));
  assert.throws(() => parseBackup(JSON.stringify(huge)), /too large/);
  const manyLines = JSON.parse(json());
  manyLines.lines = Array.from({ length: 20_001 }, () => ({}));
  assert.throws(() => parseBackup(JSON.stringify(manyLines)), /too large/);
});

test('csvCell guards formulas and quotes', () => {
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell('+5'), "'+5");
  assert.equal(csvCell('-5'), "'-5");
  assert.equal(csvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(csvCell('\tx'), "'\tx");
  assert.equal(csvCell('\rx'), '"\'\rx"');
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
});

test('CSV rows are rectangular, include deleted numbers and never start a cell with a minus', () => {
  const w = world();
  w.inspections[0] = { ...w.inspections[0], customerName: '=HYPERLINK("x")' };
  const csv = toCSV(w.inspections, w.items, w.lines, w.tombstones);
  assert.ok(csv.endsWith('\r\n'));
  const rows = csv.trim().split('\r\n');
  assert.equal(rows[0], CSV_HEADER.join(','));
  assert.ok(rows.some((r) => r.startsWith('LS-0003,DELETED,2026-12-05')));
  assert.ok(rows.some((r) => r.includes(`"'=HYPERLINK(""x"")"`)));
  for (const r of rows) assert.ok(!/(^|,)-/.test(r), r);
  const cols = (r) => r.replace(/"(?:[^"]|"")*"/g, 'x').split(',').length;
  for (const r of rows) assert.equal(cols(r), CSV_HEADER.length, r);
  const labor = rows.find((r) => r.includes('Front pads'));
  assert.ok(labor.includes(',Labor,1:30,120.00,,,,180.00,8.25,APPROVED,D. Okafor,2026-12-05,Text,'));
  const part = rows.find((r) => r.includes('Pad set'));
  assert.ok(part.includes(',Part,,,2.5,10.00,25,31.25,8.25,AWAITING,'));
});

test('report HTML escapes every interpolated string', () => {
  const w = world();
  const evil = '<script>alert("x")</script> & \'q\'';
  const i = { ...w.inspections[0], customerName: evil, notes: evil, model: evil };
  const items = w.items.map((it) => ({ ...it, name: evil, note: evil }));
  const lines = w.lines.map((l) => ({ ...l, description: evil }));
  const s = { ...settings, businessName: evil, businessContact: evil };
  for (const html of [inspectionReportHtml(i, items, s), estimateHtml(i, items, lines, s)]) {
    assert.ok(!html.includes('<script>'));
    assert.ok(html.includes('&lt;script&gt;'));
  }
  assert.equal(esc('<&>"\''), '&lt;&amp;&gt;&quot;&#39;');
});

test('the estimate PDF shows formulas, records and separate totals; the report shows grades as words', () => {
  const w = world();
  const html = estimateHtml(w.inspections[0], w.items, w.lines, settings);
  assert.ok(html.includes('APPROVED'));
  assert.ok(html.includes('AWAITING'));
  assert.ok(html.includes('not an electronic signature'));
  assert.ok(html.includes('Approved total'));
  assert.ok(html.includes('Declined total'));
  assert.ok(html.includes('D. Okafor, 2026-12-05, Text'));
  const report = inspectionReportHtml(w.inspections[0], w.items.filter((i) => i.inspectionId === 'ins1'), settings);
  assert.ok(report.includes('>FIX<'));
  assert.ok(report.includes('>WATCH<'));
  assert.ok(report.includes('NOT GRADED'));
  assert.ok(report.includes('1 FIX'));
  assert.ok(/not a safety, roadworthiness or repair-quality certificate/.test(report));
});
