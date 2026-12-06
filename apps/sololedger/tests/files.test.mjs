import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { categories, entry, fullData, settings } from './fixtures.mjs';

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

test('csv export has one row per entry in the documented column order', () => {
  const data = fullData();
  const csv = d.toCSV({ fiscalStartMonth: 1, categories, entries: data.entries });
  const rows = csv.trim().split('\r\n');
  assert.equal(rows[0], 'Ref,Date,Quarter start,Kind,Status,Description,Category,Payment method,Amount entered,Amount type,Tax rate %,Net,Tax,Gross,Money in,Money out,Adjusts,Void reason,Note');
  assert.equal(rows.length, 1 + data.entries.length);
  // oldest first: the September line
  assert.equal(rows[1], 'E-0006,2026-09-30,2026-07-01,Expense,Active,Stamps,Supplies,Cash,1.00,Includes tax,0,1.00,0.00,1.00,,1.00,,,');
  // income included in tax: gross 120.00, tax 20.00 at 20 %
  assert.equal(rows[2], 'E-0001,2026-10-05,2026-10-01,Income,Active,Tutoring,Sales,Cash,120.00,Includes tax,20,100.00,20.00,120.00,120.00,,,,');
  // expense excluding tax: 60.00 + 12.00
  assert.equal(rows[3], 'E-0002,2026-10-06,2026-10-01,Expense,Active,Books,Supplies,Cash,60.00,Excludes tax,20,60.00,12.00,72.00,,72.00,,,');
  assert.ok(csv.endsWith('\r\n'));
});

test('csv marks void entries with their reason and links adjustments', () => {
  const data = fullData();
  const adj = entry({ id: 'eG', number: 8, date: '2026-12-05', kind: 'expense', adjustsId: 'eA', description: 'Adjusts E-0001' });
  const csv = d.toCSV({ fiscalStartMonth: 1, categories, entries: [...data.entries, adj] });
  assert.ok(csv.includes(',Income,Void,Tutoring,Sales,Cash,50.00,Includes tax,20,41.67,8.33,50.00,50.00,,,Duplicate,'));
  const row = csv.trim().split('\r\n').find((r) => r.startsWith('E-0008'));
  assert.ok(row.includes(',E-0001,'));
});

test('csv never starts a numeric cell with a minus and neutralises text cells', () => {
  const evil = entry({ description: '=HYPERLINK("x")', note: '@cmd', method: '+1' });
  const csv = d.toCSV({ fiscalStartMonth: 1, categories, entries: [evil] });
  const row = csv.trim().split('\r\n')[1];
  assert.ok(row.includes('"\'=HYPERLINK(""x"")"'));
  assert.ok(row.includes(",'@cmd"));
  assert.ok(row.includes(",'+1,"));
  for (const cell of row.split(',')) assert.ok(!/^-\d/.test(cell));
});

test('backup round trip keeps every record', () => {
  const data = fullData();
  const text = JSON.stringify(d.makeBackup(data, new Date('2026-12-05T10:00:00Z')));
  const back = d.parseBackup(text);
  assert.equal(back.format, 'sololedger-backup');
  assert.equal(back.exportedAt, '2026-12-05T10:00:00.000Z');
  assert.deepEqual(back.entries, data.entries);
  assert.deepEqual(back.rates, data.rates);
  assert.deepEqual(back.categories, data.categories);
  assert.deepEqual(back.counters, data.counters);
  assert.deepEqual(back.quarterEvents, data.quarterEvents);
  assert.deepEqual(back.settings, settings);
});

const backupOf = (mutate) => {
  const copy = JSON.parse(JSON.stringify(d.makeBackup(fullData(), new Date())));
  mutate(copy);
  return JSON.stringify(copy);
};
const rejects = (mutate, pattern) => assert.throws(() => d.parseBackup(backupOf(mutate)), pattern ?? RangeError);

test('malformed, foreign and oversized backups are rejected', () => {
  assert.throws(() => d.parseBackup('not json'), /not a SoloLedger backup/);
  assert.throws(() => d.parseBackup('[]'), RangeError);
  assert.throws(() => d.parseBackup('null'), RangeError);
  assert.throws(() => d.parseBackup('x'.repeat(d.MAX_BACKUP_CHARS + 1)), /too large/);
  rejects((b) => { b.format = 'cabquote-backup'; }, /not a SoloLedger backup/);
  rejects((b) => { b.version = 2; }, /different version/);
  rejects((b) => { delete b.entries; }, /incomplete/);
  rejects((b) => { b.counters = 'x'; });
});

test('restore refuses bad records anywhere in the collection', () => {
  rejects((b) => { b.entries[3].amountMinor = -1; });
  rejects((b) => { b.entries[3].amountMinor = 1.5; });
  rejects((b) => { b.entries[3].taxBps = 20000; });
  rejects((b) => { b.entries[3].date = '2026-13-01'; });
  rejects((b) => { b.entries[3].kind = 'gift'; });
  rejects((b) => { b.entries[4].voided = null; });
  rejects((b) => { b.entries[0].voided = { on: '2026-10-10', reason: 'x' }; });
  rejects((b) => { b.settings.currency = 'DOLLARS'; });
  rejects((b) => { b.settings.fiscalStartMonth = 0; });
  rejects((b) => { b.rates[0].bps = 10001; });
  rejects((b) => { b.entries[0].description = 12; });
});

test('restore checks ids, numbers, counters and foreign keys across the whole collection', () => {
  rejects((b) => { b.entries[1].id = b.entries[0].id; }, /duplicate entry ids/);
  rejects((b) => { b.entries[1].number = b.entries[0].number; }, /duplicate entry numbers/);
  rejects((b) => { b.rates[1].id = b.rates[0].id; }, /duplicate rate ids/);
  rejects((b) => { b.categories[1].id = b.categories[0].id; }, /duplicate category ids/);
  rejects((b) => { b.counters.nextEntry = 6; }, /reuse a number/);
  rejects((b) => { b.entries[0].categoryId = 'cat-missing'; }, /missing category/);
  rejects((b) => { b.entries[1].adjustsId = 'nope'; }, /missing entry/);
  rejects((b) => { b.entries[0].adjustsId = b.entries[1].id; }, /after the entry it corrects/);
  rejects((b) => { b.entries[1].adjustsId = b.entries[1].id; }, /after the entry it corrects/);
});

test('restore checks the quarter history', () => {
  rejects((b) => { b.quarterEvents[0].kind = 'reopened'; b.quarterEvents[0].reason = 'x'; }, /out of order/);
  rejects((b) => { b.quarterEvents.push({ id: 'q2', quarterStart: '2026-07-01', kind: 'closed', on: '2026-10-03', reason: '' }); }, /out of order/);
  rejects((b) => { b.quarterEvents.push({ id: 'q2', quarterStart: '2026-07-01', kind: 'reopened', on: '2026-10-03', reason: '' }); }, /needs a reason/);
  rejects((b) => { b.quarterEvents[0].quarterStart = '2026-08-01'; }, /quarter start month/);
  rejects((b) => { b.quarterEvents.push({ ...b.quarterEvents[0] }); }, /duplicate quarter event ids/);
  const ok = JSON.parse(backupOf((b) => { b.quarterEvents.push({ id: 'q2', quarterStart: '2026-07-01', kind: 'reopened', on: '2026-10-03', reason: 'Late receipt' }); }));
  assert.equal(d.parseBackup(JSON.stringify(ok)).quarterEvents.length, 2);
});

test('restore caps the number of rates, categories and entries', () => {
  rejects((b) => { b.rates = Array.from({ length: d.MAX_RATES + 1 }, (_, i) => ({ id: `r${i}`, name: `R${i}`, bps: 1 })); }, /too many rates/);
  rejects((b) => { b.categories = Array.from({ length: d.MAX_CATEGORIES + 1 }, (_, i) => ({ id: `c${i}`, name: `C${i}` })); }, /too many categories/);
});

test('counters never go backwards on restore, and never reuse a number', () => {
  assert.deepEqual(d.mergeCounters({ nextEntry: 50 }, { nextEntry: 10 }), { nextEntry: 50 });
  assert.deepEqual(d.mergeCounters({ nextEntry: 5 }, { nextEntry: 10 }), { nextEntry: 10 });
  assert.deepEqual(d.makeCounters({ nextEntry: 7 }), { nextEntry: 7 });
  assert.throws(() => d.makeCounters({ nextEntry: 0 }), RangeError);
  assert.throws(() => d.makeCounters({ nextEntry: 2.5 }), RangeError);
});

test('assertIntegrity accepts the fixture and works on the same data the repository restores', () => {
  assert.doesNotThrow(() => d.assertIntegrity(fullData()));
});

test('report text is escaped and lists every line in tape order', () => {
  assert.equal(d.esc(`<b a="1">&'`), '&lt;b a=&quot;1&quot;&gt;&amp;&#39;');
  const data = fullData();
  const evil = entry({ id: 'eX', number: 9, date: '2026-10-20', description: '<script>alert(1)</script>', note: '' });
  const html = d.quarterHtml({ entries: [...data.entries, evil], categories, settings: { ...settings, businessName: 'A & B <Co>' }, start: '2026-10-01' });
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('A &amp; B &lt;Co&gt;'));
  assert.ok(html.includes('Q4 2026'));
  assert.ok(html.includes('Tax position (collected minus paid, for your records)'));
  assert.ok(html.includes('void: Duplicate'));
  assert.ok(!html.includes('Stamps'));
  assert.ok(html.includes('Nothing is filed.'));
});
