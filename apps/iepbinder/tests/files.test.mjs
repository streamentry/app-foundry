import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, action, child, claim, fullData, meeting } from './fixtures.mjs';

test('csvCell guards formula injection and quotes special characters', () => {
  assert.equal(d.csvCell('=1+1'), "'=1+1");
  assert.equal(d.csvCell('+cmd'), "'+cmd");
  assert.equal(d.csvCell('-5'), "'-5");
  assert.equal(d.csvCell('@SUM'), "'@SUM");
  assert.equal(d.csvCell('\tx'), "'\tx");
  assert.equal(d.csvCell('\rx'), '"\'\rx"');
  assert.equal(d.csvCell('a,b'), '"a,b"');
  assert.equal(d.csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(d.csvCell('plain'), 'plain');
});

test('csv has one sheet with all three tabs and plain amounts', () => {
  const text = d.toCSV(fullData());
  const lines = text.trim().split('\r\n');
  assert.equal(lines[0], d.CSV_HEADER.join(','));
  assert.ok(lines.some((l) => l.startsWith('Meeting,Sam,2026-12-01,,IEP,')));
  assert.equal(lines.filter((l) => l.startsWith('Action,')).length, 2);
  assert.ok(lines.some((l) => l.startsWith('Incident,Sam,2026-12-03,14:30,Call,Fell at recess,Logged,Teacher')));
  const c1 = lines.find((l) => l.startsWith('Claim,Sam'));
  assert.ok(c1.includes(',120.00,0.00,120.00,'));
  assert.ok(text.endsWith('\r\n'));
});

test('csv escapes hostile text from every tab', () => {
  const data = fullData();
  const hostile = {
    ...data,
    meetings: [d.makeMeeting(meeting({ notes: '=HYPERLINK("x")', actions: [action({ text: '@evil' })] }))],
    claims: [d.makeClaim(claim({ provider: '+1 Clinic', service: '-bad' }))],
  };
  const text = d.toCSV(hostile);
  assert.ok(text.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(text.includes("'@evil"));
  assert.ok(text.includes("'+1 Clinic"));
  assert.ok(text.includes("'-bad"));
});

test('backup round trip keeps every record', () => {
  const data = fullData();
  const backup = d.makeBackup(data, new Date('2026-12-05T10:00:00Z'));
  const parsed = d.parseBackup(JSON.stringify(backup));
  assert.deepEqual(parsed.children, data.children);
  assert.deepEqual(parsed.meetings, data.meetings);
  assert.deepEqual(parsed.incidents, data.incidents);
  assert.deepEqual(parsed.claims, data.claims);
  assert.equal(parsed.exportedAt, '2026-12-05T10:00:00.000Z');
  assert.equal(parsed.format, 'iepbinder-backup');
});

const withBackup = (edit) => {
  const b = JSON.parse(JSON.stringify(d.makeBackup(fullData(), new Date())));
  edit(b);
  return JSON.stringify(b);
};

test('backup rejects non-JSON, wrong format, wrong version and oversize text', () => {
  assert.throws(() => d.parseBackup('nope'), /not an IEPBinder backup/);
  assert.throws(() => d.parseBackup('[]'), /not valid/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.format = 'other'; })), /not an IEPBinder backup/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.version = 2; })), /different version/);
  assert.throws(() => d.parseBackup('x'.repeat(d.MAX_BACKUP_CHARS + 1)), /too large/);
});

test('backup rejects malformed records anywhere in the collection', () => {
  assert.throws(() => d.parseBackup(withBackup((b) => { b.claims[1].chargedMinor = -5; })), /out of range/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.claims[0].status = 'paid'; })), /Claim status/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.incidents[0].time = '99:99'; })), /Times/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.meetings[0].actions[0].dueOn = 'later'; })), /due date/i);
  assert.throws(() => d.parseBackup(withBackup((b) => { delete b.meetings; })), /incomplete/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.settings.currency = 'XXX'; })), /Currency/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.children[0].name = 42; })), /name is missing/);
});

test('backup rejects broken foreign keys and duplicate ids', () => {
  assert.throws(() => d.parseBackup(withBackup((b) => { b.meetings[0].childId = 'ghost'; })), /missing child/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.incidents[0].childId = 'ghost'; })), /missing child/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.claims[0].childId = 'ghost'; })), /missing child/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.children[1].id = 'ch1'; })), /duplicate child/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.claims[1].id = 'c1'; })), /duplicate claim/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.meetings[0].actions[1].meetingId = 'm2'; })), /another meeting/);
  assert.throws(() => d.parseBackup(withBackup((b) => { b.children = []; b.meetings = []; b.incidents = []; b.claims = []; })), /at least one child/);
});

test('backup enforces size caps on collections', () => {
  const many = (n) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, name: 'N' }));
  assert.throws(() => d.parseBackup(withBackup((b) => { b.children = many(d.MAX_BACKUP_CHILDREN + 1); b.meetings = []; b.incidents = []; b.claims = []; })), /too many children/);
});

test('an action id repeated across meetings is rejected', () => {
  const data = fullData();
  const second = d.makeMeeting(meeting({ id: 'm2', actions: [action({ meetingId: 'm2', id: 'a1' })] }));
  assert.throws(() => d.assertIntegrity({ ...data, meetings: [...data.meetings, second] }), /duplicate action/);
});

test('meeting report escapes every interpolated string', () => {
  const m = d.makeMeeting(meeting({ notes: '<script>alert(1)</script>', attendees: [{ role: 'teacher', name: 'A&B "Q"' }], actions: [action({ text: '<b>x</b>' })] }));
  const html = d.meetingHtml(m, { id: 'ch1', name: '<Sam>' }, TODAY);
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<b>x</b>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('A&amp;B &quot;Q&quot;'));
  assert.ok(html.includes('&lt;Sam&gt;'));
  assert.ok(html.includes('Not legal, educational or insurance advice'));
  assert.ok(html.includes('Overdue') || html.includes('Open') || html.includes('Due soon'));
});

test('claims report shows totals to the cent and the over-reimbursement note', () => {
  const claims = [
    d.makeClaim(claim({ chargedMinor: 10005 })),
    d.makeClaim(claim({ id: 'c2', chargedMinor: 5000, status: 'reimbursed', submittedOn: '2026-11-25', attempts: 1, reimbursedMinor: 5500, outcomeOn: '2026-12-01' })),
  ];
  const html = d.claimsHtml(claims, child, 'USD', '2026-11-01', '2026-11-30');
  assert.ok(html.includes('$150.05'));
  assert.ok(html.includes('$55.00'));
  assert.ok(html.includes('$100.05'));
  assert.ok(html.includes('Paid $5.00 over'));
  assert.ok(html.includes('2 claims'));
  const escaped = d.claimsHtml([d.makeClaim(claim({ provider: '<i>x</i>' }))], child, 'USD', '2026-11-01', '2026-11-30');
  assert.ok(!escaped.includes('<i>x</i>'));
});

test('csv outputs zero outstanding for a closed claim so the column sums to the open total', () => {
  const closed = d.makeClaim(claim({ id: 'c9', status: 'closed', closedOn: '2026-12-01', closeReason: 'Gave up', chargedMinor: 5000 }));
  const data = { ...fullData(), claims: [d.makeClaim(claim()), closed] };
  const rows = d.toCSV(data).trim().split('\r\n').filter((l) => l.startsWith('Claim,'));
  assert.equal(rows.length, 2);
  assert.ok(rows.some((l) => l.includes(',120.00,0.00,120.00,')));
  assert.ok(rows.some((l) => l.includes(',50.00,0.00,0.00,')));
});

test('claims report uses logical alignment and a locale-based direction', () => {
  const html = d.claimsHtml([d.makeClaim(claim())], child, 'USD', '2026-11-01', '2026-11-30', 'ar-EG');
  assert.ok(html.startsWith('<html dir="rtl">'));
  assert.ok(!/text-align:\s*(left|right)/.test(html));
  assert.ok(d.claimsHtml([], child, 'USD', '2026-11-01', '2026-11-30').startsWith('<html dir="ltr">'));
  assert.equal(d.directionFor('he-IL'), 'rtl');
  assert.equal(d.directionFor('en-US'), 'ltr');
});
