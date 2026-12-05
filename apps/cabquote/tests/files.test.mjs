import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, customer, draftQuote, fullData, settings } from './fixtures.mjs';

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

test('csv export has quotes, invoices, payments and deleted drafts with plain amounts', () => {
  const data = fullData();
  const evil = { ...customer, name: '=HYPERLINK("x")' };
  const csv = d.toCSV({ ...data, customers: [evil] });
  const rows = csv.trim().split('\r\n');
  assert.equal(rows[0], d.CSV_HEADER.join(','));
  assert.ok(rows.some((r) => r.startsWith('Quote,Q-0005,deleted draft')));
  assert.ok(rows.some((r) => r.startsWith('Quote,Q-0001,invoiced,"\'=HYPERLINK(""x"")"')));
  assert.ok(rows.some((r) => r.startsWith('Invoice,INV-0007,Part paid')));
  assert.ok(rows.some((r) => r.startsWith('Payment,Q-0001,,,,,2026-12-04,,,,,100.00')));
  assert.ok(csv.includes(',305.00,'));
  assert.ok(csv.includes(',205.00,'));
  assert.ok(csv.endsWith('\r\n'));
});

test('backup round trip keeps every record', () => {
  const data = fullData();
  const text = JSON.stringify(d.makeBackup(data, new Date('2026-12-05T10:00:00Z')));
  const back = d.parseBackup(text);
  assert.equal(back.format, 'cabquote-backup');
  assert.equal(back.exportedAt, '2026-12-05T10:00:00.000Z');
  assert.deepEqual(back.quotes, data.quotes);
  assert.deepEqual(back.invoices, data.invoices);
  assert.deepEqual(back.payments, data.payments);
  assert.deepEqual(back.counters, data.counters);
  assert.deepEqual(back.tombstones, data.tombstones);
  assert.deepEqual(back.priceItems, data.priceItems);
});

const backupOf = (mutate) => {
  const copy = JSON.parse(JSON.stringify(d.makeBackup(fullData(), new Date())));
  mutate(copy);
  return JSON.stringify(copy);
};

test('backup rejects anything malformed', () => {
  assert.throws(() => d.parseBackup('not json'), /not a CabQuote backup/);
  assert.throws(() => d.parseBackup('[]'), RangeError);
  assert.throws(() => d.parseBackup('{}'), /not a CabQuote backup/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.version = 2; })), /different version/);
  assert.throws(() => d.parseBackup(backupOf((b) => { delete b.quotes; })), /incomplete/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.quotes[0].status = 'bogus'; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.quotes[0].lines[0].qtyHundredths = 1.5; })), RangeError);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.settings.currency = 'dollars'; })), RangeError);
  assert.throws(() => d.parseBackup('x'.repeat(d.MAX_BACKUP_CHARS + 1)), /too large/);
});

test('backup rejects broken links, reused numbers and tampered money', () => {
  assert.throws(() => d.parseBackup(backupOf((b) => { b.quotes[0].customerId = 'ghost'; })), /missing customer/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.tombstones[0].number = 1; })), /duplicate quote numbers/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.counters.nextQuote = 1; })), /reuse a number/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.counters.nextInvoice = 7; })), /reuse a number/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.invoices[0].snapshot.totals.totalMinor = 1; })), /does not match/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.invoices[0].snapshot.lines[0].unitPriceMinor = 1; })), /does not match/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.invoices[0].quoteId = 'ghost'; })), /does not match its quote/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.invoices[0].label = 'INV-0099'; })), /not valid/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.payments[0].amountMinor = 99999999; })), /more than/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.payments[0].quoteId = 'ghost'; })), /missing quote/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.payments[0].invoiceId = null; })), /does not match/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.payments.push({ ...b.payments[0] }); })), /duplicate payment/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.invoices.push({ ...b.invoices[0], id: 'i2' }); })), /duplicate/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.invoices[0].snapshot.currency = 'EUR'; })), /currency/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.invoices = []; })), /no invoice/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.invoices[0].voided = { on: TODAY, reason: 'x' }; })), /void invoice has payments/);
});

test('reports escape every interpolated string and print from the snapshot', () => {
  const evil = '<script>alert(1)</script>&"\'';
  assert.equal(d.esc(evil), '&lt;script&gt;alert(1)&lt;/script&gt;&amp;&quot;&#39;');
  const q = draftQuote({ title: evil, notes: evil, jobAddress: evil });
  const html = d.quoteHtml(q, { ...customer, name: evil }, { ...settings, businessName: evil, terms: evil });
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('Q-0001'));
  assert.ok(html.includes('$305.00'));
  const data = fullData();
  const inv = { ...data.invoices[0], snapshot: { ...data.invoices[0].snapshot, businessName: evil } };
  const invHtml = d.invoiceHtml(inv, data.payments);
  assert.ok(!invHtml.includes('<script>'));
  assert.ok(invHtml.includes('INV-0007'));
  assert.ok(invHtml.includes('$205.00'));
  assert.ok(/not an electronic signature/i.test(invHtml));
});

test('text message summary has the number and total only', () => {
  const text = d.quoteSmsText(draftQuote(), customer, settings);
  assert.ok(text.includes('Q-0001'));
  assert.ok(text.includes('$305.00'));
  assert.ok(text.includes('Ace Plumbing'));
});
