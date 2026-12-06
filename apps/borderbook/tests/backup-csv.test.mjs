import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, fullData } from './fixtures.mjs';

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

test('csv has trips with inclusive day counts, balances, rates, rules and the threshold', () => {
  const csv = d.toCSV(fullData(), TODAY);
  const rows = csv.trim().split('\r\n');
  assert.equal(rows[0], d.CSV_HEADER.join(','));
  assert.ok(rows.includes('Trip,FR,,2026-03-01,2026-03-10,10,,"\'=HYPERLINK(""x"")"'));
  assert.ok(rows.includes('Trip,PT,,2026-11-20,,16,,home base'));
  assert.ok(rows.includes('Planned trip,DE,,2027-02-01,2027-02-05,5,,'));
  assert.ok(rows.includes('Balance,Everyday,USD,2026-03-03,,,2500.00,'));
  assert.ok(rows.includes('Balance,Euro savings,EUR,2026-05-01,,,12345.67,'));
  assert.ok(rows.includes('Rate,EUR,USD,2026,,,1.0842,you set this'));
  assert.ok(rows.includes('Threshold,Threshold,USD,,,,10000.00,you set this'));
  assert.ok(rows.some((r) => r.startsWith('Rule,Rule A,,,,90,,Rolling 180 days; travel days: both; places: ES FR')));
  assert.ok(csv.endsWith('\r\n'));
});

test('csv guards a malicious account label', () => {
  const x = fullData();
  x.accounts[0] = { ...x.accounts[0], label: '+cmd' };
  assert.ok(d.toCSV(x, TODAY).includes("Balance,'+cmd,USD"));
});

test('backup round trip keeps every record', () => {
  const data = fullData();
  const back = d.parseBackup(JSON.stringify(d.makeBackup(data, new Date('2026-12-05T10:00:00Z'))));
  assert.equal(back.format, 'borderbook-backup');
  assert.equal(back.exportedAt, '2026-12-05T10:00:00.000Z');
  assert.deepEqual(back.settings, data.settings);
  assert.deepEqual(back.rules, data.rules);
  assert.deepEqual(back.trips, data.trips);
  assert.deepEqual(back.accounts, data.accounts);
  assert.deepEqual(back.entries, data.entries);
  assert.deepEqual(back.rates, data.rates);
});

const backupOf = (mutate) => {
  const copy = JSON.parse(JSON.stringify(d.makeBackup(fullData(), new Date())));
  mutate(copy);
  return JSON.stringify(copy);
};

test('restore rejects malformed, oversized and wrong-format files', () => {
  assert.throws(() => d.parseBackup('not json'), /not a BorderBook backup/);
  assert.throws(() => d.parseBackup('[]'), /not valid/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.format = 'other'; })), /not a BorderBook backup/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.version = 2; })), /different version/);
  assert.throws(() => d.parseBackup('x'.repeat(d.MAX_BACKUP_CHARS + 1)), /too large/);
  assert.throws(() => d.parseBackup(backupOf((b) => { delete b.trips; })), /incomplete/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.trips = Array.from({ length: d.MAX_TRIPS + 1 }, () => b.trips[0]); })), /too many/);
});

test('restore validates the whole collection and its foreign keys', () => {
  assert.throws(() => d.parseBackup(backupOf((b) => { b.trips[1].entry = '2026-03-05'; b.trips[1].place = 'FR'; })), /overlap/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.trips[1].id = 't1'; })), /duplicate trip ids/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.entries[0].accountId = 'nope'; })), /missing account/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.entries[1].date = '2026-01-15'; b.entries[1].accountId = 'a1'; })), /duplicate balances/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.rates.push({ ...b.rates[0] }); })), /duplicate rates/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.rates[0].currency = 'USD'; })), /home currency/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.trips[0].place = 'ZZ'; })), /place/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.trips[0].exit = '2026-02-01'; })), /before the entry/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.rules[0].window = { type: 'WEEKLY' }; })), /window/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.rules[0].travelMode = 'ALL'; })), /travel/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.accounts[0].currency = 'XXX'; })), /currency/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.entries[0].balanceMinor = '5'; })), /not a number/);
  assert.throws(() => d.parseBackup(backupOf((b) => { b.settings.nearDays = 500; })), /Near limit/);
});

test('report escapes every interpolated string and states the scope', () => {
  const x = fullData();
  x.trips[0] = { ...x.trips[0], note: '<script>alert(1)</script>' };
  x.rules[0] = { ...x.rules[0], name: 'A & "B"' };
  x.accounts[0] = { ...x.accounts[0], label: "<b>x</b>'" };
  const html = d.yearReportHtml(x, 2026, TODAY, (c) => `<${c}>`);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('A &amp; &quot;B&quot;'));
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;&#39;'));
  assert.ok(html.includes('&lt;FR&gt; (FR)'));
  assert.ok(html.includes('Not tax, residency or immigration advice.'));
  assert.ok(html.includes('Above your threshold by $5,885.18'));
  assert.ok(html.includes('you set') || html.includes('Threshold you set'));
});

test('report withholds the threshold verdict when a rate is missing and reads rules as of a date in the year', () => {
  const x = { ...fullData(), rates: [] };
  const html = d.yearReportHtml(x, 2026, TODAY);
  assert.ok(html.includes('Add every needed rate'));
  assert.equal(d.reportDate(2025, TODAY), '2025-12-31');
  assert.equal(d.reportDate(2027, TODAY), '2027-01-01');
  assert.equal(d.reportDate(2026, TODAY), TODAY);
  assert.ok(d.escapeHtml('<&>"\'').includes('&lt;&amp;&gt;&quot;&#39;'));
});
