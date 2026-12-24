import test from 'node:test';
import assert from 'node:assert/strict';
import { addStop, voidStop, holding } from '../src/domain/ledger.ts';
import { statement, statementText } from '../src/domain/statement.ts';
import { entriesCsv, cell } from '../src/domain/csv.ts';
import { exportBackup, parseBackup, BACKUP_MAX_BYTES } from '../src/domain/backup.ts';
import { DEFAULT_SETTINGS } from '../src/domain/settings.ts';
import { addDays, daysBetween, isDay, dayOf } from '../src/domain/days.ts';
import { book2, stop, TODAY } from './kit.mjs';

function month() {
  let b = book2();
  b = addStop(b, stop('s1', 'cafe', '2026-11-20', [['milk', 10, 0]]), TODAY);
  b = addStop(
    b,
    stop(
      's2',
      'cafe',
      '2026-12-02',
      [
        ['milk', 6, 8],
        ['bread', 3, 0],
      ],
      'left at side gate',
    ),
    TODAY,
  );
  b = addStop(b, stop('s3', 'cafe', '2026-12-09', [['milk', 0, 2, 1]]), TODAY);
  b = addStop(b, stop('s4', 'cafe', '2026-12-10', [['milk', 50, 0]]), TODAY);
  b = voidStop(b, 's4', 99);
  b = addStop(b, stop('s5', 'deli', '2026-12-05', [['milk', 4, 0]]), TODAY);
  return b;
}

test('days: plain calendar arithmetic without time zones', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(daysBetween('2026-11-02', '2026-12-24'), 52);
  assert.equal(isDay('2026-02-29'), false);
  assert.equal(isDay('2026-2-9'), false);
  assert.equal(isDay('2028-02-29'), true);
  assert.equal(dayOf(new Date(2026, 11, 24, 23, 59)), '2026-12-24');
});

test('a statement carries the opening balance forward and leaves out voided stops', () => {
  const s = statement(month(), 'cafe', '2026-12-01', '2026-12-31');
  assert.deepEqual(s.rows, [
    { typeId: 'milk', name: 'Milk crate', opening: 10, out: 6, back: 10, lost: 1, closing: 5 },
    { typeId: 'bread', name: 'Bread tray', opening: 0, out: 3, back: 0, lost: 0, closing: 3 },
  ]);
  assert.deepEqual(
    s.stops.map((x) => x.stopId),
    ['s2', 's3'],
  );
  assert.deepEqual(holding(month(), 'cafe'), { milk: 5, bread: 3 });
});

test('a statement for a quiet period still shows what is held', () => {
  const s = statement(month(), 'cafe', '2026-12-15', '2026-12-24');
  assert.deepEqual(
    s.rows.map((r) => [r.typeId, r.opening, r.closing]),
    [
      ['milk', 5, 5],
      ['bread', 3, 3],
    ],
  );
  assert.equal(s.stops.length, 0);
});

test('the shared statement is plain text that names the period and every count', () => {
  const text = statementText(statement(month(), 'cafe', '2026-12-01', '2026-12-31'), {
    business: 'Hill Dairy',
    customer: 'Corner Cafe',
  });
  assert.match(text, /Hill Dairy/);
  assert.match(text, /Corner Cafe/);
  assert.match(text, /2026-12-01 to 2026-12-31/);
  assert.match(text, /Milk crate: held at start 10, out 6, back 10, lost 1, held at end 5/);
  assert.match(text, /2026-12-02 {2}Milk crate out 6, back 8; Bread tray out 3\n/);
  assert.doesNotMatch(text, /50/);
  assert.doesNotMatch(text, /side gate/, 'notes are private');
});

test('CSV: one line per crate line, voided ones marked, cells safe for spreadsheets', () => {
  const csv = entriesCsv(month());
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], 'day,customer,crate,out,back,lost,note,voided,stop');
  assert.equal(lines.length, 1 + 6);
  assert.ok(lines.includes('2026-12-02,Corner Cafe,Bread tray,3,0,0,left at side gate,,s2'));
  assert.ok(lines.some((l) => l.startsWith('2026-12-10,Corner Cafe,Milk crate,50,0,0,,yes')));
  assert.equal(cell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(cell('+44 20'), "'+44 20");
  assert.equal(cell('-3'), "'-3");
  assert.equal(cell('@home'), "'@home");
  assert.equal(cell('a,b'), '"a,b"');
  assert.equal(cell('say "hi"'), '"say ""hi"""');
  assert.equal(cell('two\nlines'), '"two\nlines"');
});

test('a backup restores the same book and settings', () => {
  const b = month();
  const settings = { ...DEFAULT_SETTINGS, business: 'Hill Dairy', overdueDays: 21 };
  const text = exportBackup(b, settings, 1234);
  const r = parseBackup(text);
  assert.equal(r.ok, true);
  assert.deepEqual(r.book, b);
  assert.deepEqual(r.settings, settings);
  assert.equal(r.exportedAt, 1234);
});

test('a backup that is damaged or from elsewhere is refused whole, with a reason', () => {
  const good = JSON.parse(exportBackup(month(), DEFAULT_SETTINGS, 1));
  const bad = (change) => {
    const copy = structuredClone(good);
    change(copy);
    return parseBackup(JSON.stringify(copy));
  };
  assert.deepEqual(parseBackup('not json'), { ok: false, reason: 'not_json' });
  assert.deepEqual(parseBackup('x'.repeat(BACKUP_MAX_BYTES + 1)), {
    ok: false,
    reason: 'too_large',
  });
  assert.equal(bad((c) => (c.app = 'shelfdue')).reason, 'wrong_app');
  assert.equal(bad((c) => (c.version = 2)).reason, 'newer_version');
  assert.equal(bad((c) => (c.book.entries[0].customerId = 'ghost')).reason, 'broken_link');
  assert.equal(bad((c) => (c.book.entries[0].typeId = 'ghost')).reason, 'broken_link');
  assert.equal(bad((c) => (c.book.entries[0].out = -4)).reason, 'bad_entry');
  assert.equal(bad((c) => (c.book.entries[0].day = '2026-13-01')).reason, 'bad_entry');
  assert.equal(bad((c) => c.book.entries.push({ ...c.book.entries[0] })).reason, 'duplicate_id');
  assert.equal(
    bad((c) => c.book.customers.push({ ...c.book.customers[0], id: 'other' })).reason,
    'duplicate_name',
  );
  assert.equal(bad((c) => (c.book.types[0].name = '')).reason, 'bad_type');
  assert.equal(bad((c) => (c.book.customers[0].name = 7)).reason, 'bad_customer');
  assert.equal(bad((c) => delete c.book).reason, 'bad_shape');
  assert.equal(bad((c) => (c.settings.overdueDays = 0)).reason, 'bad_settings');
  assert.equal(
    bad((c) => (c.book.entries[0].extra = 'x')).ok,
    true,
    'unknown fields are dropped, not fatal',
  );
  assert.equal('extra' in bad((c) => (c.book.entries[0].extra = 'x')).book.entries[0], false);
});
