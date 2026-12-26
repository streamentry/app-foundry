import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  csvCell, dialable, escapeHtml, finishVisit, mailUrl, REPORT_DISCLAIMER, setTaskResult, smsUrl, startVisit, summarizeSite,
  telUrl, textSummary, toCSV, voidVisit,
} from '../src/domain/index.ts';
import { at, sampleChecklist, sampleSite } from './helpers.mjs';

const { areas, tasks } = sampleChecklist();
const site = sampleSite();

function visit(id, d, minutes, marks) {
  let v = startVisit({ id, siteId: 'site1', areas, tasks, cleaner: 'Sam', now: at(2026, 12, d, 22, 0) });
  for (const [t, s, detail] of marks) v = setTaskResult(v, t, s, detail);
  const end = v.startedAt + minutes * 60_000;
  return finishVisit(v, end, end);
}

const visits = [
  visit('v1', 1, 90, [['t1', 'done'], ['t2', 'done'], ['t3', 'skipped', { skipReason: 'supplies' }]]),
  visit('v2', 2, 60, [['t1', 'issue', { note: 'Mat torn' }], ['t2', 'skipped', { skipReason: 'noAccess' }], ['t3', 'skipped', { skipReason: 'supplies' }]]),
  voidVisit(visit('v3', 3, 30, []), 'Wrong site', at(2026, 12, 4)),
];
const NOW = at(2026, 12, 5, 8);

test('summarizeSite totals match hand counts', () => {
  const s = summarizeSite(site, visits, '2026-11-30', '2026-12-05', '2026-12-05', NOW);
  // Mon 11-30 .. Fri 12-04 expected (5 days; 12-05 is Saturday).
  assert.equal(s.expectedDays, 5);
  assert.equal(s.visitCount, 2);
  assert.deepEqual(s.missedDates, ['2026-11-30', '2026-12-03', '2026-12-04']);
  assert.equal(s.issueCount, 1);
  assert.equal(s.skippedCount, 3);
  assert.deepEqual(s.skippedByReason, { noAccess: 1, supplies: 2, time: 0, clientRequest: 0, other: 0 });
  assert.equal(s.voidedCount, 1);
  assert.equal(s.totalMinutes, 150);
  assert.deepEqual(s.issues, [{ date: '2026-12-02', area: 'Entry', task: 'Vacuum mat', note: 'Mat torn' }]);
  assert.deepEqual(s.visits.map((r) => [r.visitId, r.status, r.done, r.skipped, r.issues]), [
    ['v1', 'done', 2, 1, 0], ['v2', 'doneWithIssues', 0, 2, 1],
  ]);
});

test('summarizeSite respects the date range', () => {
  const s = summarizeSite(site, visits, '2026-12-02', '2026-12-02', '2026-12-05', NOW);
  assert.equal(s.visitCount, 1);
  assert.equal(s.expectedDays, 1);
  assert.deepEqual(s.missedDates, []);
  assert.equal(s.totalMinutes, 60);
});

test('textSummary uses the exact disclaimer and lists missed days', () => {
  const s = summarizeSite(site, visits, '2026-11-30', '2026-12-05', '2026-12-05', NOW);
  const text = textSummary(s, 'Bright Crew', { date: (k) => k, duration: (m) => `${m} min` });
  assert.ok(text.includes('Harbor Dental: 2026-11-30 to 2026-12-05'));
  assert.ok(text.includes('From Bright Crew'));
  assert.ok(text.includes('Missed days: 3 (2026-11-30, 2026-12-03, 2026-12-04)'));
  assert.ok(text.includes('Tasks skipped: 3 (No access 1, Supplies 2)'));
  assert.ok(text.endsWith(REPORT_DISCLAIMER));
  assert.equal(REPORT_DISCLAIMER,
    "Generated from the cleaner's own records on this device. Times are as recorded by the phone. Not independently verified.");
});

test('escapeHtml neutralises markup and quotes', () => {
  assert.equal(escapeHtml(`<img src=x onerror="a()">&'`), '&lt;img src=x onerror=&quot;a()&quot;&gt;&amp;&#39;');
  assert.equal(escapeHtml('plain'), 'plain');
});

test('csvCell prefixes formula starters and quotes special characters', () => {
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(csvCell('-2'), "'-2");
  assert.equal(csvCell('@x'), "'@x");
  assert.equal(csvCell('\tx'), "'\tx");
  assert.equal(csvCell('\rx'), '"\'\rx"');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('two\nlines'), '"two\nlines"');
  assert.equal(csvCell(12), '12');
  assert.equal(csvCell(null), '');
});

test('toCSV has a header, one row per visit and missed-day rows', () => {
  const evil = visit('v4', 4, 10, []);
  const sites = [site];
  const csv = toCSV(sites, [...visits, { ...evil, notes: '=HYPERLINK("x")' }], '2026-12-05', NOW);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], 'Kind,Site,Date,Cleaner,Start,End,Minutes,Done,Skipped,Issues,Status,Notes');
  assert.equal(lines.filter((l) => l.startsWith('visit,')).length, 4);
  // 11-30 and 12-03 are missed (12-04 now has a visit; 12-03 void visit does not count).
  assert.equal(lines.filter((l) => l.startsWith('missed,')).length, 2);
  assert.ok(lines.some((l) => l.includes("'=HYPERLINK")));
  assert.ok(lines.some((l) => l.includes('Void: Wrong site')));
});

test('contact links', () => {
  assert.equal(dialable('+1 (555) 010-0199'), '+15550100199');
  assert.equal(dialable('555.0100'), '5550100');
  assert.equal(dialable('n/a'), '');
  assert.equal(telUrl('(555) 0100'), 'tel:5550100');
  assert.equal(telUrl(''), null);
  assert.equal(smsUrl('+1 555 0100', 'Hi & bye'), 'sms:+15550100?body=Hi%20%26%20bye');
  assert.equal(mailUrl(' pat@example.com ', 'Report', 'a\nb'), 'mailto:pat%40example.com?subject=Report&body=a%0Ab');
});

import { reportHtml } from '../src/domain/index.ts';

test('reportHtml escapes every interpolated string and carries the disclaimer', () => {
  const hostile = '<script>alert(1)</script>';
  const v = visit('vx', 4, 20, [['t1', 'issue', { note: hostile }]]);
  const s = summarizeSite(sampleSite({ name: hostile, address: hostile }), [{ ...v, cleaner: hostile }], '2026-12-01', '2026-12-05', '2026-12-05', NOW);
  const html = reportHtml(s, hostile, hostile, { date: (k) => k, time: () => 't', duration: (m) => `${m}m` });
  assert.ok(!html.includes('<script>alert'), 'no raw script tag');
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes("Generated from the cleaner&#39;s own records on this device. Times are as recorded by the phone. Not independently verified."));
  assert.ok(html.includes('Expected days'));
});

test('reportHtml says "1 issue" and "0 issues"', () => {
  const s = summarizeSite(site, visits, '2026-11-30', '2026-12-05', '2026-12-05', NOW);
  const html = reportHtml(s, 'Biz', '', { date: (k) => k, time: () => 't', duration: (m) => `${m}m` });
  assert.match(html, /0 done, 2 skipped, 1 issue</);
  assert.match(html, /2 done, 1 skipped, 0 issues/);
});
