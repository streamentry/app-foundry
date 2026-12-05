import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { at, build, expenseInput, handoverInput, incidentInput, noteInput, settings } from './helpers.mjs';

function sample() {
  const h = build(handoverInput({ place: '=HYPERLINK("x")', children: ['Ana'] }));
  const i = d.applyEdit(build(incidentInput({ offsetMin: 120 })), incidentInput({ text: 'Moved by "an hour", twice.', offsetMin: 120 }), new Date('2026-12-06T09:00:00Z')).entry;
  const x = d.withdrawEntry(build(expenseInput({ description: '<b>Trip</b> & fee' })), 'Entered twice', new Date('2026-12-06T10:00:00Z'));
  const e2 = d.transitionReimbursement(build(expenseInput({ amountMinor: 12345, otherShareBps: 5000, description: 'Glasses' })), 'REQUESTED', new Date('2026-12-06T11:00:00Z'));
  const n = build(noteInput());
  return [h, i, x, e2, n];
}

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

test('csv lists every entry in time order with plain amounts, revisions and withdrawn reasons', () => {
  const csv = d.toCSV(sample(), settings);
  const rows = csv.trim().split('\r\n');
  assert.equal(rows[0], d.CSV_HEADER.join(','));
  assert.equal(rows.length - 1, 5);
  assert.ok(csv.endsWith('\r\n'));
  assert.ok(csv.includes('\'=HYPERLINK(""x"")'));
  assert.ok(csv.includes('123.45,Me,50,61.73,61.72,Requested'));
  assert.ok(csv.includes('Withdrawn,'));
  assert.ok(csv.includes('Entered twice'));
  assert.ok(csv.includes('+02:00'));
  assert.ok(csv.includes('What happened ""Pickup moved without notice."" to'));
  assert.ok(csv.indexOf('Called school office.') < csv.indexOf('Trip'));
});

test('backup round trip keeps every record, revision and withdrawal', () => {
  const entries = sample();
  const data = { settings, counters: { nextSeq: 50 }, entries };
  const back = d.parseBackup(JSON.stringify(d.makeBackup(data, new Date('2026-12-05T10:00:00Z'))));
  assert.equal(back.format, 'parentlog-backup');
  assert.equal(back.exportedAt, '2026-12-05T10:00:00.000Z');
  assert.deepEqual(back.entries, entries);
  assert.deepEqual(back.counters, { nextSeq: 50 });
  assert.deepEqual(back.settings, settings);
});

const mutate = (fn, nextSeq = 50) => {
  const b = JSON.parse(JSON.stringify(d.makeBackup({ settings, counters: { nextSeq }, entries: sample() }, new Date())));
  fn(b);
  return JSON.stringify(b);
};

test('backup parsing rejects malformed, foreign, oversized and inconsistent files', () => {
  assert.throws(() => d.parseBackup('not json'), /not a ParentLog backup/);
  assert.throws(() => d.parseBackup('[]'), RangeError);
  assert.throws(() => d.parseBackup(mutate((b) => { b.format = 'other'; })), /not a ParentLog backup/);
  assert.throws(() => d.parseBackup(mutate((b) => { b.version = 2; })), /different version/);
  assert.throws(() => d.parseBackup('x'.repeat(d.MAX_BACKUP_CHARS + 1)), /too large/);
  assert.throws(() => d.parseBackup(mutate((b) => { b.entries[1].seq = b.entries[0].seq; })), /duplicate entry numbers/);
  assert.throws(() => d.parseBackup(mutate((b) => { b.entries[1].id = b.entries[0].id; })), /duplicate entry ids/);
  assert.throws(() => d.parseBackup(mutate(() => undefined, 3)), /reuse/);
  assert.throws(() => d.parseBackup(mutate((b) => { delete b.entries; })), /incomplete/);
  assert.throws(() => d.parseBackup(mutate((b) => { b.entries.push(...Array.from({ length: d.MAX_BACKUP_ENTRIES }, () => ({}))); })), /too many/);
});

test('backup parsing rejects tampered entries', () => {
  const find = (b, kind) => b.entries.find((e) => e.kind === kind);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'handover').lateMinutes = 3; })), /lateness/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'handover').outcome = 'ON_TIME'; })), /outcome/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'handover').outcome = 'MISSED'; })), /inconsistent/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'handover').occurredAt = '2026-12-05T09:00:00.000Z'; })), /time does not match/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'incident').revisions[0].changes[0].after = 'Something else'; })), /do not match/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'incident').revisions[0].changes[0].field = 'amount'; })), /unknown field/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'incident').revisions[0].n = 2; })), /out of order/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'incident').revisions[0].at = '2020-01-01T00:00:00.000Z'; })), /before its entry/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'expense').reimbursement = 'PAID'; })), /reimbursement/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'expense').amountMinor = 0; })), /amount/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'expense').otherShareBps = 20000; })), /share/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'note').createdAt = '2026-12-05'; })), /valid time/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'note').kind = 'diary'; })), /type/);
  assert.throws(() => d.parseBackup(mutate((b) => { find(b, 'note').children = ['a,b']; })), /commas/);
  assert.throws(() => d.parseBackup(mutate((b) => { b.settings.graceMinutes = 999; })), /Grace/);
  assert.throws(() => d.parseBackup(mutate((b) => { b.settings.currency = 'dollars'; })), /currency/);
});

test('report escapes every interpolated string and carries the footer', () => {
  const html = d.reportHtml({ entries: sample(), settings: { ...settings, otherParentLabel: '<i>Sam</i>' }, from: '2026-12-01', to: '2026-12-31', generatedOn: '2026-12-10', locale: 'en-US' });
  assert.ok(html.includes('Created by the user in ParentLog on 2026-12-10. Not verified by any third party.'));
  assert.ok(html.includes('&lt;b&gt;Trip&lt;/b&gt; &amp; fee'));
  assert.ok(!html.includes('<b>Trip'));
  assert.ok(!html.includes('<i>Sam</i>'));
  assert.ok(html.includes('&lt;i&gt;Sam&lt;/i&gt;'));
  assert.ok(html.includes('&quot;x&quot;'));
  assert.equal(d.esc(`<a href="x" onclick='y'>&</a>`), '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
});

test('report shows revision marks, withdrawn reasons, original local time, the expense table and balance', () => {
  const html = d.reportHtml({ entries: sample(), settings, from: '2026-12-01', to: '2026-12-31', generatedOn: '2026-12-10', locale: 'en-US' });
  assert.ok(html.includes('Edited 1 time'));
  assert.ok(html.includes('Pickup moved without notice.'));
  assert.ok(html.includes('Withdrawn</strong>'));
  assert.ok(html.includes('Entered twice'));
  assert.ok(html.includes('Shared expenses'));
  assert.ok(html.includes('$61.73'));
  assert.ok(html.includes('Sam owes me $61.73'));
  assert.ok(html.includes('Dec 4, 2026, 19:00') || html.includes('Dec 4, 2026 at 7:00') || /Dec 4, 2026.*7:00/.test(html));
  assert.ok(html.includes('12 min late'));
});

test('report range keeps only entries whose own local day is inside it', () => {
  const entries = sample();
  const html = d.reportHtml({ entries, settings, from: '2026-12-05', to: '2026-12-05', generatedOn: '2026-12-10', locale: 'en-US' });
  assert.ok(html.includes('1 entry.'));
  assert.ok(html.includes('School gate') || html.includes('HYPERLINK'));
  assert.ok(!html.includes('Glasses'));
  const empty = d.reportHtml({ entries, settings, from: '2025-01-01', to: '2025-01-31', generatedOn: '2026-12-10' });
  assert.ok(empty.includes('No entries in this range.'));
  assert.ok(!empty.includes('Shared expenses'));
  assert.equal(d.entriesInRange(entries, '2026-12-01', '2026-12-31').length, 5);
  assert.deepEqual(d.entriesInRange(entries, '2026-12-01', '2026-12-31').map((e) => e.occurredAt), [...entries.map((e) => e.occurredAt)].sort());
});

test('readEntry reads what the stored body and columns reassemble to', () => {
  const [h, i] = sample();
  assert.deepEqual(d.readEntry(JSON.parse(JSON.stringify(h))), h);
  assert.deepEqual(d.readEntry(JSON.parse(JSON.stringify(i))), i);
  assert.throws(() => d.readEntry(null), RangeError);
  assert.equal(at('2026-12-05T08:00:00.000Z').toISOString(), h.scheduledAt);
});
