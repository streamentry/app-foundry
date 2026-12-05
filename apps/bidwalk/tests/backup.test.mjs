import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  acceptBid, addRoom, BACKUP_FORMAT, BACKUP_VERSION, bidHtml, createBid, CSV_HEADER, csvCell, deleteDraft, esc, makeBackup, makeSettings,
  parseBackup, presentBid, selectionsHtml, setSelection, toCSV, upsertLine, voidBid,
} from '../src/domain/index.ts';
import { line, newBidInput, sampleBid, selection, TODAY } from './helpers.mjs';

const settings = makeSettings({ businessName: 'Alvarez Build', businessContact: '555-0100', defaultMarkupBps: 1000, defaultContingencyBps: 500 });
const acceptance = { name: 'R. Alvarez', acceptedOn: TODAY, method: 'email', note: 'Reply of 4 Dec' };

function world() {
  const b1 = setSelection(sampleBid({ id: 'b1' }), 'r1', 'l2', selection(424_000));
  const b2base = createBid(2, newBidInput({ id: 'b2', title: 'Pine Ave deck' }), TODAY);
  let b2 = addRoom(b2base.bid, { id: 'q1', kind: 'exterior', name: 'Deck', lines: [] });
  b2 = upsertLine(b2, 'q1', line('m1', 'Boards', 1200, 450, { unit: 'ft' }));
  const accepted = acceptBid(presentBid(b2, TODAY), acceptance);
  const b3 = createBid(3, newBidInput({ id: 'b3', title: 'Oak Ct' }), TODAY);
  const voided = voidBid(b3.bid, TODAY, 'Client moved');
  const b4 = createBid(4, newBidInput({ id: 'b4', title: 'Draft to delete' }), TODAY);
  return { bids: [b1, accepted, voided], tombstones: [deleteDraft(b4.bid, TODAY)], next: 5 };
}

const json = (w = world()) => JSON.stringify(makeBackup(settings, w.bids, w.tombstones, w.next, new Date('2026-12-05T10:00:00Z')));
const mutate = (fn, w = world()) => { const b = JSON.parse(json(w)); fn(b); return JSON.stringify(b); };

test('backup round-trips exactly: bids, rooms, lines, selections, records, tombstones, counter, settings', () => {
  const w = world();
  const parsed = parseBackup(json(w));
  assert.equal(parsed.format, BACKUP_FORMAT);
  assert.equal(parsed.version, BACKUP_VERSION);
  assert.deepEqual(parsed.bids, w.bids);
  assert.deepEqual(parsed.tombstones, w.tombstones);
  assert.deepEqual(parsed.settings, settings);
  assert.equal(parsed.nextBidNumber, 5);
  assert.equal(parsed.exportedAt, '2026-12-05T10:00:00.000Z');
  assert.equal(parsed.bids[0].rooms[0].lines[1].selection.actualMinor, 424_000);
  assert.equal(parsed.bids[1].acceptance.method, 'email');
  assert.equal(parsed.bids[2].voided.from, 'draft');
});

test('room and line order survives the round-trip', () => {
  const w = world();
  const parsed = parseBackup(json(w));
  assert.deepEqual(parsed.bids[0].rooms.map((r) => r.id), ['r1', 'r2']);
  assert.deepEqual(parsed.bids[0].rooms[0].lines.map((l) => l.id), ['l1', 'l2', 'l3']);
});

test('an empty backup is valid and settings default when absent', () => {
  const b = JSON.parse(json({ bids: [], tombstones: [], next: 1 }));
  delete b.settings;
  const parsed = parseBackup(JSON.stringify(b));
  assert.equal(parsed.bids.length, 0);
  assert.equal(parsed.settings.defaultMarkupBps, 0);
});

test('malformed files are rejected whole', () => {
  assert.throws(() => parseBackup('not json'), /not a BidWalk backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  assert.throws(() => parseBackup('{}'), /not a BidWalk backup/);
  assert.throws(() => parseBackup(JSON.stringify({ format: 'changeslip-backup', version: 1 })), /not a BidWalk backup/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 0; })), /not supported/);
  assert.throws(() => parseBackup(mutate((b) => { delete b.rooms; })), /incomplete/);
  assert.throws(() => parseBackup(mutate((b) => { delete b.nextBidNumber; })), /not a number/);
});

test('field-level damage is rejected', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.bids[0].title = 5; })), /title is missing/);
  assert.throws(() => parseBackup(mutate((b) => { b.bids[0].markupBps = '10'; })), /not a number/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].qtyHundredths = 0; })), /Quantity is out of range/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].unitCostMinor = -1; })), /Unit cost is out of range/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].unitCostMinor = 1.5; })), /out of range/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].category = 'magic'; })), /Unknown category/);
  assert.throws(() => parseBackup(mutate((b) => { b.rooms[0].kind = 'attic'; })), /Unknown room type/);
  assert.throws(() => parseBackup(mutate((b) => { b.bids[0].currency = 'dollars'; })), /three-letter/);
  assert.throws(() => parseBackup(mutate((b) => { b.bids[0].createdOn = '2026-02-31'; })), /does not exist/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].selection = { item: 'x', actualMinor: 1, selectedOn: '2026-12-05' }; })), /Only an allowance line/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[1].selection.actualMinor = -5; })), /Actual price is out of range/);
});

test('foreign keys: rooms need a bid and lines need a room', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.rooms[0].bidId = 'ghost'; })), /rooms for a missing bid/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[0].roomId = 'ghost'; })), /lines for a missing room/);
});

test('duplicate ids are rejected', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.bids[1].id = b.bids[0].id; })), /duplicate bids/);
  assert.throws(() => parseBackup(mutate((b) => { b.rooms[1].id = b.rooms[0].id; })), /duplicate rooms/);
  assert.throws(() => parseBackup(mutate((b) => { b.lines[1].id = b.lines[0].id; })), /duplicate lines/);
});

test('numbers: duplicates, a counter that would reuse one, and a tombstone clash are rejected', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.bids[1].number = 1; })), /used twice/);
  assert.throws(() => parseBackup(mutate((b) => { b.nextBidNumber = 4; })), /would reuse/);
  assert.throws(() => parseBackup(mutate((b) => { b.tombstones[0].number = 1; })), /used twice/);
  assert.throws(() => parseBackup(mutate((b) => { b.nextBidNumber = 0; })), /out of range/);
});

test('status and records must agree', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.bids[1].acceptance = null; })), /Acceptance record does not match/);
  assert.throws(() => parseBackup(mutate((b) => { b.bids[0].status = 'accepted'; })), /does not match/);
  assert.throws(() => parseBackup(mutate((b) => { b.bids[2].voided.reason = ''; })), /Reason for voiding is required/);
  assert.throws(() => parseBackup(mutate((b) => { b.bids[1].acceptance.method = 'fax'; })), /Choose how/);
});

test('size caps are enforced before anything else', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.bids = Array.from({ length: 501 }, () => ({})); })), /too large/);
  assert.throws(() => parseBackup(mutate((b) => { b.tombstones = Array.from({ length: 5001 }, () => ({})); })), /too large/);
});

test('csvCell guards formulas and quotes', () => {
  for (const lead of ['=', '+', '-', '@', '\t', '\r']) assert.equal(csvCell(`${lead}1+1`).replace(/^"|"$/g, '')[0], "'");
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('two\nlines'), '"two\nlines"');
});

test('CSV has one row per line, the deleted draft, and no cell starting with a formula character', () => {
  const w = world();
  w.bids[0] = upsertLine(w.bids[0], 'r2', line('evil', '=HYPERLINK("x")', 100, 100));
  const text = toCSV(w.bids, w.tombstones);
  const rows = text.trim().split('\r\n');
  assert.equal(rows[0], CSV_HEADER.join(','));
  assert.equal(rows.length, 1 + 6 + 1 + 1 + 1); // header, b1: 6 lines, b2: 1, b3: bid row only, b4: deleted draft
  assert.ok(rows.some((r) => r.includes('DELETED DRAFT') && r.startsWith('BW-004')));
  assert.ok(text.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(rows.some((r) => r.includes('Cabinets') && r.endsWith(',Shaker oak,4240.00,2026-12-05,240.00')));
  assert.ok(!/(^|,)-/.test(text));
  assert.ok(rows.findIndex((r) => r.startsWith('BW-001')) < rows.findIndex((r) => r.startsWith('BW-002')));
});

test('PDF html escapes every interpolated string', () => {
  const evil = '<script>alert(1)</script> & "q" \'s\'';
  let bid = setSelection(sampleBid({ title: evil, client: evil, address: evil, notes: evil }), 'r1', 'l2', { item: evil, actualMinor: 424_000, selectedOn: TODAY });
  bid = upsertLine(bid, 'r1', line('e1', evil, 100, 100, { unit: evil }));
  for (const html of [bidHtml(bid, { ...settings, businessName: evil, businessContact: evil }), selectionsHtml(bid, settings)]) {
    assert.ok(!html.includes('<script>'));
    assert.ok(html.includes('&lt;script&gt;'));
  }
  assert.equal(esc('<&>"\''), '&lt;&amp;&gt;&quot;&#39;');
});

test('bid PDF carries rooms, allowances, totals and the not-a-signature note', () => {
  const html = bidHtml(acceptBid(presentBid(sampleBid(), TODAY), acceptance), settings);
  assert.ok(html.includes('Kitchen subtotal'));
  assert.ok(html.includes('allowance'));
  assert.ok(html.includes('Markup 10%'));
  assert.ok(html.includes('Tax 8.25%'));
  assert.ok(html.includes('10,013.37'));
  assert.ok(html.includes('not an electronic signature'));
  assert.ok(html.includes('Alvarez Build'));
});

test('selections PDF shows the overage in words and excludes it from the total', () => {
  const html = selectionsHtml(setSelection(sampleBid(), 'r1', 'l2', selection(424_000)), settings);
  assert.ok(html.includes('Over by'));
  assert.ok(html.includes('240.00'));
  assert.ok(html.includes('not included in the bid total'));
  assert.ok(selectionsHtml(sampleBid({ rooms: [] }), settings).includes('No allowance lines'));
});
