import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BACKUP_FORMAT, BACKUP_VERSION, changeOrderHtml, createChangeOrder, CSV_HEADER, csvCell, deleteDraft,
  esc, ledgerHtml, makeBackup, makeSettings, parseBackup, toCSV, voidChangeOrder,
} from '../src/domain/index.ts';
import { approved, draft, line, project, rejected, sampleInput, sent, TODAY } from './helpers.mjs';

const settings = makeSettings({ businessName: 'Alvarez Build', businessContact: '555-0100', defaultTaxBps: 825 });

function world() {
  let p = project();
  const mk = (id) => {
    const r = createChangeOrder(p, sampleInput({ id, lines: [line(`${id}-l`, 'Work', 100, 1000)] }), TODAY);
    p = r.project;
    return r.co;
  };
  const c1 = mk('c1');
  const c2 = mk('c2');
  const c3 = mk('c3');
  return { projects: [p], cos: [c1, voidChangeOrder(c2, TODAY, 'Duplicate')], tombstones: [deleteDraft(c3, TODAY)] };
}

const json = (w = world()) => JSON.stringify(makeBackup(settings, w.projects, w.cos, w.tombstones, new Date('2026-12-05T10:00:00Z')));
const mutate = (fn, w = world()) => { const b = JSON.parse(json(w)); fn(b); return JSON.stringify(b); };

test('backup round-trips exactly, including tombstones and settings', () => {
  const w = world();
  const parsed = parseBackup(json(w));
  assert.equal(parsed.format, BACKUP_FORMAT);
  assert.equal(parsed.version, BACKUP_VERSION);
  assert.deepEqual(parsed.projects, w.projects);
  assert.deepEqual(parsed.changeOrders, w.cos);
  assert.deepEqual(parsed.tombstones, w.tombstones);
  assert.deepEqual(parsed.settings, settings);
  assert.equal(parsed.exportedAt, '2026-12-05T10:00:00.000Z');
});

test('backup with approved, rejected and sent change orders round-trips', () => {
  const p = project({ nextNumber: 10 });
  const cos = [
    { ...approved({ id: 'x1' }), number: 1 }, { ...rejected({ id: 'x2' }), number: 2 }, { ...sent({ id: 'x3' }), number: 3 },
    { ...draft({ id: 'x4' }), number: 4 },
  ].map((c, i) => ({ ...c, lines: c.lines.map((l) => ({ ...l, id: `${c.id}-${i}-${l.id}` })) }));
  const parsed = parseBackup(JSON.stringify(makeBackup(settings, [p], cos, [], new Date())));
  assert.deepEqual(parsed.changeOrders, cos);
  assert.equal(parsed.changeOrders[0].approval.approverName, 'R. Alvarez');
});

test('an empty backup is valid and settings default when absent', () => {
  const b = JSON.parse(json({ projects: [], cos: [], tombstones: [] }));
  delete b.settings;
  const parsed = parseBackup(JSON.stringify(b));
  assert.equal(parsed.projects.length, 0);
  assert.equal(parsed.settings.defaultTaxBps, 0);
});

test('malformed files are rejected whole', () => {
  assert.throws(() => parseBackup('not json'), /not a ChangeSlip backup/);
  assert.throws(() => parseBackup('[]'), RangeError);
  assert.throws(() => parseBackup('{"format":"other","version":1}'), /not a ChangeSlip backup/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 2; })), /newer version/);
  assert.throws(() => parseBackup(mutate((b) => { b.version = 0; })), /not supported/);
  assert.throws(() => parseBackup(mutate((b) => { delete b.tombstones; })), /incomplete/);
  assert.throws(() => parseBackup(mutate((b) => { b.projects = {}; })), /incomplete/);
});

test('whole-collection rules: duplicates and foreign keys', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.projects.push(b.projects[0]); })), /duplicate projects/);
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders.push(b.changeOrders[0]); })), /duplicate change orders/);
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[0].projectId = 'ghost'; })), /missing project/);
  assert.throws(() => parseBackup(mutate((b) => { b.tombstones[0].projectId = 'ghost'; })), /missing project/);
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[1].lines[0].id = b.changeOrders[0].lines[0].id; })), /duplicate line items/);
});

test('number rules: no reused numbers, counter must stay ahead of every used number', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[1].number = b.changeOrders[0].number; })), /reuses a change order number/);
  assert.throws(() => parseBackup(mutate((b) => { b.tombstones[0].number = b.changeOrders[0].number; })), /reuses/);
  assert.throws(() => parseBackup(mutate((b) => { b.projects[0].nextNumber = 3; })), /next number/); // tombstone is CO-003
  assert.throws(() => parseBackup(mutate((b) => { b.projects[0].nextNumber = 1; })), /next number/);
  assert.doesNotThrow(() => parseBackup(mutate((b) => { b.projects[0].nextNumber = 50; })));
});

test('records must be internally valid', () => {
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[0].status = 'approved'; })), RangeError); // no approval record
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[0].status = 'bogus'; })), /Unknown status/);
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[0].lines[0].qtyHundredths = 0; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[0].lines[0].unitPriceMinor = 1.5; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[0].lines[0].unitPriceMinor = '10'; })), /not a number/);
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[0].isCredit = 'no'; })), /true or false/);
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[0].createdOn = '2026-02-30'; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.projects[0].currency = 'usd'; })), /three-letter/);
  assert.throws(() => parseBackup(mutate((b) => { b.projects[0].originalMinor = -1; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.projects[0].name = ''; })), /required/);
  assert.throws(() => parseBackup(mutate((b) => { b.settings.defaultTaxBps = 20_000; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.tombstones[0].deletedOn = 'soon'; })), RangeError);
  assert.throws(() => parseBackup(mutate((b) => { b.changeOrders[1].voided.reason = ' '; })), /required/);
});

test('csvCell neutralises spreadsheet formulas and quotes specials', () => {
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(csvCell('-2'), "'-2");
  assert.equal(csvCell('@cmd'), "'@cmd");
  assert.equal(csvCell('\tTab'), "'\tTab");
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell('=1,2'), '"\'=1,2"');
});

test('CSV export: header, one row per CO, tombstone rows, no leading-minus cells', () => {
  const w = world();
  const evil = { ...w.cos[0], title: '=HYPERLINK("http://x")' };
  const csv = toCSV(w.projects, [evil, w.cos[1]], w.tombstones);
  const lines = csv.split('\r\n');
  assert.equal(lines[0], CSV_HEADER.join(','));
  assert.equal(lines.length, 1 + 3 + 1); // header + 2 COs + 1 deleted draft + trailing empty
  assert.ok(csv.includes('"\'=HYPERLINK(""http://x"")"'));
  assert.match(lines[1], /^Maple St kitchen,R\. Alvarez,USD,CO-001,/);
  assert.match(lines[3], /CO-003.*DELETED DRAFT/);
  assert.match(lines[2], /VOID/);
  assert.ok(!/(^|,)-/.test(csv), 'no cell starts with a minus sign');
  const credit = toCSV(w.projects, [{ ...w.cos[0], isCredit: true }], []);
  assert.match(credit, /,Credit,1,10\.00,/);
});

test('CSV amounts are plain decimals from integer cents', () => {
  const p = project();
  const c = { ...draft(), number: 1 };
  const row = toCSV([p], [c], []).split('\r\n')[1].split(',');
  assert.equal(row[CSV_HEADER.indexOf('Subtotal')], '305.00');
  assert.equal(row[CSV_HEADER.indexOf('Tax rate %')], '8.25');
  assert.equal(row[CSV_HEADER.indexOf('Tax')], '25.16');
  assert.equal(row[CSV_HEADER.indexOf('Total')], '330.16');
  assert.equal(row[CSV_HEADER.indexOf('Counts toward revised sum')], 'No');
});

test('PDF html escapes every interpolated string', () => {
  const p = project({ name: '<script>alert(1)</script>', client: 'A&B "Co"', address: "1 <b>Main</b>\n'Unit' 2" });
  const co = { ...draft({ title: '<img src=x onerror=1>', description: '<b>bold</b>\nsecond line', lines: [line('l', '<i>x</i>', 100, 100, '<u>')] }), number: 7 };
  const s = makeSettings({ businessName: '<svg onload=1>', businessContact: 'a@b.c\n<x>', defaultTaxBps: 0 });
  for (const html of [changeOrderHtml(co, p, [co], s), ledgerHtml(p, [co], [{ projectId: 'p1', number: 2, deletedOn: TODAY }], s, TODAY)]) {
    assert.ok(!/<script>|<img|<svg|<b>|<i>|<u>|<x>/.test(html.replace(/<style>[\s\S]*?<\/style>/, '')), 'no raw tag from user data');
    assert.ok(html.includes('&lt;'));
  }
  const html = changeOrderHtml(co, p, [co], s);
  assert.ok(html.includes('CO-007'));
  assert.ok(html.includes('&lt;b&gt;bold&lt;/b&gt;<br>second line'));
  assert.ok(html.includes('not an electronic signature'));
  assert.ok(html.includes('Revised contract sum if this change order is approved'));
  assert.equal(esc(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');
});

test('approved slip shows the approval record and the revised sum', () => {
  const p = project();
  const a = { ...approved(), number: 1 };
  const html = changeOrderHtml(a, p, [a], settings);
  assert.ok(html.includes('Approval record'));
  assert.ok(html.includes('R. Alvarez'));
  assert.ok(html.includes('APPROVED'));
  assert.ok(!html.includes('if this change order is approved'));
  assert.ok(html.includes('$250,330.16') || html.includes('250,330.16'));
});
