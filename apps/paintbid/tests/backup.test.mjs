import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BACKUP_FORMAT, csvCell, DEFAULT_SETTINGS, esc, makeBackup, makeSettings, parseBackup, quoteHtml, quoteSummaryText, toCSV,
} from '../src/domain/index.ts';
import { accepted, declined, draft, room, TODAY } from './helpers.mjs';

const settings = makeSettings({ ...DEFAULT_SETTINGS, businessName: 'Roller & Co', terms: 'Net 7 days', setupDone: true });
const quotes = () => [draft({}, 1), accepted({ id: 'q-b', rooms: [room({ id: 'rb', openings: [{ id: 'ob', label: 'Door', count: 1, areaHundredths: 2100 }] })] }), declined({ id: 'q-c', rooms: [room({ id: 'rc', openings: [] })] })]
  .map((q, i) => ({ ...q, number: i + 1 }));
const backupJson = (mutate) => {
  const b = makeBackup(settings, 5, quotes(), [{ number: 4, deletedOn: TODAY }], new Date('2026-12-06T10:00:00Z'));
  const copy = JSON.parse(JSON.stringify(b));
  if (mutate) mutate(copy);
  return JSON.stringify(copy);
};

test('backup round-trips every record exactly', () => {
  const parsed = parseBackup(backupJson());
  assert.equal(parsed.format, BACKUP_FORMAT);
  assert.equal(parsed.nextNumber, 5);
  assert.deepEqual(parsed.quotes, quotes());
  assert.deepEqual(parsed.tombstones, [{ number: 4, deletedOn: TODAY }]);
  assert.deepEqual(parsed.settings, settings);
  assert.equal(parsed.quotes[1].acceptance.name, 'R. Alvarez');
});

test('backup rejects anything that is not a whole, valid PaintBid file', () => {
  assert.throws(() => parseBackup('not json'), /not a PaintBid backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  assert.throws(() => parseBackup(backupJson((b) => { b.format = 'other'; })), /not a PaintBid backup/);
  assert.throws(() => parseBackup(backupJson((b) => { b.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(backupJson((b) => { b.version = 0; })), /not supported/);
  assert.throws(() => parseBackup(backupJson((b) => { delete b.quotes; })), /incomplete/);
  assert.throws(() => parseBackup(backupJson((b) => { b.quotes[0].rooms[0].lengthH = -5; })), RangeError);
  assert.throws(() => parseBackup(backupJson((b) => { b.quotes[0].status = 'bogus'; })), RangeError);
  assert.throws(() => parseBackup(backupJson((b) => { b.quotes[0].currency = 'dollars'; })), RangeError);
  assert.throws(() => parseBackup(backupJson((b) => { b.quotes[0].rooms[0].surfaces.walls.coats = 9; })), /Coats/);
  assert.throws(() => parseBackup(backupJson((b) => { b.quotes[1].acceptance = null; })), /do not match/);
});

test('backup rejects duplicate ids and number reuse across the whole collection', () => {
  assert.throws(() => parseBackup(backupJson((b) => { b.quotes[1].id = b.quotes[0].id; })), /duplicate quotes/);
  assert.throws(() => parseBackup(backupJson((b) => { b.quotes[1].rooms[0].id = b.quotes[0].rooms[0].id; })), /duplicate rooms/);
  assert.throws(() => parseBackup(backupJson((b) => { b.quotes[1].rooms[0].openings[0].id = 'o1'; })), /duplicate openings/);
  assert.throws(() => parseBackup(backupJson((b) => { b.quotes[1].number = 1; })), /share a number/);
  assert.throws(() => parseBackup(backupJson((b) => { b.tombstones[0].number = 2; })), /share a number/);
  assert.throws(() => parseBackup(backupJson((b) => { b.nextNumber = 3; })), /reuse/);
  assert.throws(() => parseBackup(backupJson((b) => { b.nextNumber = 0; })), RangeError);
});

test('backup size caps', () => {
  assert.throws(() => parseBackup(backupJson((b) => { b.tombstones = Array.from({ length: 5001 }, (_, i) => ({ number: i + 6, deletedOn: TODAY })); })), /too large/);
});

test('CSV cells are protected against formula injection and quoted when needed', () => {
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell('+5'), "'+5");
  assert.equal(csvCell('-5'), "'-5");
  assert.equal(csvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(csvCell('\tx'), "'\tx");
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('plain'), 'plain');
});

test('CSV export lists quotes and deleted drafts in number order with unsigned amounts', () => {
  const evil = { ...draft({ customerName: '=HYPERLINK("x")' }, 1) };
  const csv = toCSV([evil, ...quotes().slice(1)], [{ number: 4, deletedOn: TODAY }], 'PB');
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 1 + 3 + 1);
  assert.ok(lines[1].startsWith('PB-0001,DRAFT,"\'=HYPERLINK(""x"")"'));
  assert.ok(lines[2].includes('ACCEPTED') && lines[2].includes('On site'));
  assert.ok(lines[4].startsWith('PB-0004,DELETED DRAFT'));
  assert.ok(lines[1].includes(',747.09,'));
  for (const line of lines.slice(1)) assert.ok(!/,-\d/.test(line));
});

test('PDF html escapes every interpolated string and shows the acceptance disclaimer', () => {
  const nasty = accepted({ customerName: '<script>alert(1)</script>', address: 'A & B "x"', rooms: [room({ name: '<img onerror=x>' })] });
  const html = quoteHtml(nasty, makeSettings({ ...settings, businessName: '<b>Biz</b>', terms: '1 < 2' }));
  assert.ok(!html.includes('<script>alert'));
  assert.ok(!html.includes('<img onerror'));
  assert.ok(!html.includes('<b>Biz</b>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('A &amp; B &quot;x&quot;'));
  assert.ok(html.includes('not an electronic signature'));
  assert.ok(html.includes('ACCEPTED'));
  assert.ok(html.includes('Quote PB-0001'));
  assert.equal(esc(`'"&<>`), '&#39;&quot;&amp;&lt;&gt;');
});

test('text summary lists rooms and the total', () => {
  const text = quoteSummaryText(draft(), settings);
  assert.ok(text.startsWith('Roller & Co: Quote PB-0001 for R. Alvarez'));
  assert.ok(text.includes('Living room: $663.10'));
  assert.ok(text.includes('Paint: $127.05'));
  assert.ok(text.includes('Discount: -$100.00'));
  assert.ok(text.endsWith('Total: $747.09'));
});

test('settings validation', () => {
  assert.throws(() => makeSettings({ ...settings, prefix: '' }), /prefix/);
  assert.throws(() => makeSettings({ ...settings, defaultCoats: 0 }), /coats/i);
  assert.throws(() => makeSettings({ ...settings, unit: 'yd' }), /feet or metres/);
  assert.equal(makeSettings({ ...settings, prefix: 'ab1' }).prefix, 'AB1');
});
