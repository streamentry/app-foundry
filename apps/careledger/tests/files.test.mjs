import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, fullData, makeCtx, matched, recipient } from './fixtures.mjs';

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
});

test('csv export has bills, expenses and tasks with plain amounts and guarded text', () => {
  const data = fullData();
  const csv = d.toCSV(data);
  const rows = csv.trim().split('\r\n');
  assert.equal(rows[0], d.CSV_HEADER.join(','));
  assert.equal(rows.length, 1 + 2 + 1 + 1);
  assert.ok(rows.some((r) => r.startsWith('Bill,Mum,2026-11-28,Lakeside Clinic,Paid,480.00,210.50,300.00,240.00,60.00,150.50')));
  assert.ok(rows.some((r) => r.startsWith('Bill,Mum,2026-11-28,City Lab,Appeal sent')));
  assert.ok(rows.some((r) => r.startsWith('Expense,Mum,2026-12-02,,,,,,,,,,,,Pharmacy,Sam,12.99')));
  assert.ok(rows.some((r) => r.includes("'=cmd")));
  assert.ok(rows.some((r) => r.startsWith('Task,,2026-12-09,Call plan')));
  assert.ok(csv.endsWith('\r\n'));
  const evil = d.toCSV({ ...data, bills: [{ ...data.bills[0], provider: '=HYPERLINK("x")' }] });
  assert.ok(evil.includes('"\'=HYPERLINK(""x"")"'));
});

test('backup round trip keeps every record', () => {
  const data = fullData();
  const back = d.parseBackup(JSON.stringify(d.makeBackup(data, new Date('2026-12-05T10:00:00Z'))));
  assert.equal(back.format, 'careledger-backup');
  assert.equal(back.exportedAt, '2026-12-05T10:00:00.000Z');
  assert.deepEqual(back.bills, data.bills);
  assert.deepEqual(back.expenses, data.expenses);
  assert.deepEqual(back.tasks, data.tasks);
  assert.deepEqual(back.recipients, data.recipients);
  assert.deepEqual(back.settings, data.settings);
});

const backupOf = (mutate) => {
  const copy = JSON.parse(JSON.stringify(d.makeBackup(fullData(), new Date())));
  mutate(copy);
  return JSON.stringify(copy);
};

test('backup rejects anything malformed', () => {
  assert.throws(() => d.parseBackup('not json'), /not a CareLedger backup/);
  assert.throws(() => d.parseBackup('[]'), RangeError);
  assert.throws(() => d.parseBackup('{}'), /not a CareLedger backup/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.version = 2; })), /different version/);
  assert.throws(() => d.parseBackup(backupOf((b) => { delete b.bills; })), /incomplete/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[0].state = 'bogus'; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[0].askedMinor = 1.5; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.settings.currency = 'dollars'; })), RangeError);
  assert.throws(() => d.parseBackup('x'.repeat(d.MAX_BACKUP_CHARS + 1)), /too large/);
});

test('backup names the first invalid record and rejects broken links and tampering', () => {
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[1].askedMinor = -5; })), /Bill 2:/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.expenses[0].amountMinor = 0; })), /Expense 1:/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[0].recipientId = 'ghost'; })), /missing recipient/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.expenses[0].recipientId = 'ghost'; })), /missing recipient/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[1].id = b.bills[0].id; })), /duplicate bill ids/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.recipients.push({ ...b.recipients[0] }); })), /duplicate recipient/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[0].payment = null; })), /paid bill only/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[0].statement = null; })), /statement/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[1].events[0].text = ''; })), /Bill 2/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[1].steps[1].id = b.bills[1].steps[0].id; })), /duplicate step ids/i);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.tasks[0].anchorDay = 40; })), /Task 1/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.bills[0].serviceDate = '2026-02-30'; })), /valid date/);
});

test('reports escape every interpolated string and show the typed statement', () => {
  const evil = '<script>alert(1)</script>&"\'';
  assert.equal(d.esc(evil), '&lt;script&gt;alert(1)&lt;/script&gt;&amp;&quot;&#39;');
  const ctx = makeCtx();
  const base = matched(ctx);
  const bill = d.addNote({ ...base, provider: evil }, evil, ctx);
  const html = d.billHtml(bill, evil, 'USD');
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('Bill asks $150.50 more than the statement shows'));
  assert.ok(html.includes('$60.00'));
  assert.ok(/Not medical, billing or legal advice/.test(html));
  const full = fullData();
  const appealHtml = d.billHtml(full.bills[1], recipient.name, 'USD');
  assert.ok(appealHtml.includes('Appeal checklist'));
  assert.ok(appealHtml.includes('Call and note the reference number'));
  assert.ok(d.billHtml(full.bills[0], 'Mum', 'USD').includes('Payment record'));
});

test('settings, recipients and ids are validated', () => {
  assert.equal(d.makeSettings({ currency: ' eur ', setupDone: true }).currency, 'EUR');
  assert.throws(() => d.makeSettings({ currency: 'EU', setupDone: true }), RangeError);
  assert.throws(() => d.makeRecipient({ id: 'r1', name: '   ' }), /required/);
  assert.throws(() => d.makeRecipient({ id: 'bad id!', name: 'Mum' }), /not valid/);
  assert.throws(() => d.cleanText('a\u0000b', 'Name'), /cannot be stored/);
  assert.ok(d.newId('b', 1, () => 0.5).startsWith('b_'));
  assert.notEqual(d.newId('b'), d.newId('b'));
  assert.equal(TODAY, '2026-12-05');
});

test('negative amounts in numeric columns export as numbers; free text is still guarded', () => {
  assert.equal(d.csvCellFor('Difference', '-150.50'), '-150.50');
  assert.equal(d.csvCellFor('Amount', '12.99'), '12.99');
  assert.equal(d.csvCellFor('Note', '-150.50'), "'-150.50");
  assert.equal(d.csvCellFor('Difference', '-1+cmd'), "'-1+cmd");
  assert.equal(d.csvCellFor('Provider or title', '-5.00'), "'-5.00");
});
