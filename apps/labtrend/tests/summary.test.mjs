import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, hba1c, ldl, med, person, res } from './fixtures.mjs';

const plain = { ...hba1c, low: null, high: null };
const views = (t, results) => d.annotate(t, results);

test('accessibility summary: count, latest value, direction and the month it is measured from', () => {
  const results = [
    res('a', 't1', '2025-11-01', 61), res('b', 't1', '2025-12-01', 60), res('c', 't1', '2026-01-01', 59),
    res('e', 't1', '2026-02-01', 58), res('f', 't1', '2026-03-15', 60), res('g', 't1', '2026-04-20', 57),
  ];
  assert.equal(d.accessibilitySummary(plain, views(plain, results)), '6 results, latest 5.7 %, down 0.3 since March 2026');
});

test('accessibility summary: up, unchanged, single, empty and unit change', () => {
  assert.equal(d.accessibilitySummary(plain, views(plain, [res('a', 't1', '2026-01-01', 50), res('b', 't1', '2026-02-01', 55)])), '2 results, latest 5.5 %, up 0.5 since January 2026');
  assert.equal(d.accessibilitySummary(plain, views(plain, [res('a', 't1', '2026-01-01', 50), res('b', 't1', '2026-02-01', 50)])), '2 results, latest 5.0 %, unchanged since January 2026');
  assert.equal(d.accessibilitySummary(plain, views(plain, [res('a', 't1', '2026-01-01', 57)])), '1 result, 5.7 %. Add another result to see a trend.');
  assert.equal(d.accessibilitySummary(plain, []), 'No results in this span.');
  const unit = views(plain, [res('a', 't1', '2026-01-01', 50), res('b', 't1', '2026-02-01', 31, { unit: 'mmol/mol' })]);
  assert.equal(d.accessibilitySummary(plain, unit), '2 results, latest 3.1 mmol/mol, unit changed since the previous result');
});

test('accessibility summary names the place against the range in plain words', () => {
  const v = views(hba1c, [res('a', 't1', '2026-01-01', 50), res('b', 't1', '2026-02-01', 60)]);
  assert.equal(d.accessibilitySummary(hba1c, v), '2 results, latest 6.0 %, up 1.0 since January 2026, above your range');
});

test('point labels carry value, date and band for a screen reader', () => {
  const [v] = views(hba1c, [res('a', 't1', '2026-03-15', 57)]);
  assert.equal(d.pointLabel(hba1c, v), '5.7 %, 2026-03-15, within your range');
  const [n] = views(ldl, [res('a', 't2', '2026-03-15', 110)]);
  assert.equal(d.pointLabel(ldl, n), '110 mg/dL, 2026-03-15');
});

const input = (over = {}) => ({
  person, tests: [hba1c], medications: [med], span: '1y', today: TODAY,
  results: [res('a', 't1', '2026-01-10', 57), res('b', 't1', '2026-04-02', 54), res('c', 't1', '2026-06-02', 60), res('e', 't1', '2026-09-02', 52)], ...over,
});

test('the last three values are newest first and inside the span', () => {
  const model = d.buildChart({ test: hba1c, results: input().results, events: [], span: '1y', today: TODAY });
  const lines = d.lastThree(hba1c, input().results, model);
  assert.deepEqual(lines.map((l) => l.value), ['5.2', '6.0', '5.4']);
  assert.equal(lines[1].band, 'Above your range');
  const short = d.buildChart({ test: hba1c, results: input().results, events: [], span: '3m', today: TODAY });
  assert.equal(d.lastThree(hba1c, input().results, short).length, 0, 'the 2 Sep result is before the 3 month window');
});

test('the summary page has the footer, the range words, the medication and no script', () => {
  const html = d.summaryHtml(input());
  assert.ok(html.includes('Typed by the user. Not a medical record or advice.'));
  assert.ok(html.includes('Lab results summary: Ana'));
  assert.ok(html.includes('Your range: 4.0 to 5.7 %'));
  assert.ok(html.includes('Metformin, 500 mg, Morning'));
  assert.ok(html.includes('Started 2026-01-05 500 mg'));
  assert.ok(!html.includes('<script'));
  assert.doesNotMatch(html, /abnormal|normal range|risk|diagnos/i);
});

test('every interpolated string is escaped', () => {
  const evil = '<script>alert(1)</script>"&';
  const html = d.summaryHtml(input({
    person: { id: 'p1', name: evil }, tests: [{ ...hba1c, name: evil, unit: evil }], medications: [{ ...med, name: evil, schedule: evil, doseUnit: evil }],
    results: [res('a', 't1', '2026-01-10', 57, { unit: evil })],
  }));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;&quot;&amp;'));
  assert.equal(d.esc(`'`), '&#39;');
});

test('at most six tests and eight medications are printed, so it stays one page', () => {
  const tests = Array.from({ length: 8 }, (_, i) => ({ ...hba1c, id: `t${i}`, name: `Test ${i}` }));
  const results = tests.map((t, i) => res(`r${i}`, t.id, '2026-05-01', 50));
  const meds = Array.from({ length: 10 }, (_, i) => ({ ...med, id: `m${i}`, name: `Med ${i}`, doses: [{ id: `dd${i}`, date: '2026-01-05', mantissa: 5, decimals: 0 }] }));
  const html = d.summaryHtml(input({ tests, results, medications: meds }));
  assert.equal(html.split('<section class="test">').length - 1, d.MAX_SUMMARY_TESTS);
  assert.equal(html.split('<li>').length - 1, d.SUMMARY_MAX_MEDICATIONS);
  assert.ok(html.includes('2 more in the app'));
});

test('an unnamed person prints as Me and a test with no results says so', () => {
  const html = d.summaryHtml(input({ person: { id: 'p1', name: '' }, results: [] }));
  assert.ok(html.includes('Lab results summary: Me'));
  assert.ok(html.includes('No results in this span'));
});

test('the small chart draws a dashed marker, a band and the points', () => {
  const events = d.medicationEvents([med]);
  const model = d.buildChart({ test: hba1c, results: input().results, events, span: '1y', today: TODAY });
  const svg = d.sparklineSvg(model);
  assert.ok(svg.includes('stroke-dasharray="3 3"'));
  assert.ok(svg.includes('fill-opacity="0.13"'));
  assert.equal(svg.split('<circle').length - 1, 4);
  assert.equal(svg.split('<line').length - 1, 1 + 3);
});

test('tests beyond the sixth are announced as not shown', () => {
  const tests = Array.from({ length: 8 }, (_, i) => ({ ...hba1c, id: `t${i}`, name: `Test ${i}` }));
  const html = d.summaryHtml(input({ tests, results: [] }));
  assert.ok(html.includes('2 more tests not shown'));
  assert.ok(!d.summaryHtml(input({ tests: tests.slice(0, 6), results: [] })).includes('not shown'));
});

test('the summary page carries the app language and direction; values stay left to right', () => {
  assert.match(d.summaryHtml(input()), /<html lang="en" dir="ltr">/);
  const html = d.summaryHtml(input({ lang: 'ar', rtl: true }));
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /td\.n \{[^}]*direction: ltr; unicode-bidi: isolate;/);
  assert.match(d.summaryHtml(input({ lang: '"><script>' })), /<html lang="en" dir="ltr">/, 'a malformed tag falls back to en');
});
