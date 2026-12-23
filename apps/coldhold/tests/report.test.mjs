import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clockText, fullDate, latinDigits, longDate, minuteText, nearDay, shortDate, shortList } from '../src/domain/display.ts';
import { tEn } from '../src/domain/messages.ts';
import { buildReading } from '../src/domain/readings.ts';
import { buildReportHtml, escapeHtml } from '../src/domain/report.ts';
import { makeUnit } from '../src/domain/units.ts';

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const cooler = makeUnit({ id: 'u1', name: '<b>Walk-in</b>', kind: 'cold', minTenths: null, maxTenths: 50, intervalHours: 4 });
const bad = buildReading({ id: 'r1', unit: cooler, tenths: 60, initials: 'jd', now: at(5, 9), action: 'Moved & chilled', note: '<script>alert(1)</script>' });
const fixed = buildReading({ id: 'r2', unit: cooler, tenths: 45, initials: 'ab', now: at(5, 10), recheckOf: 'r1' });
const other = buildReading({ id: 'r3', unit: cooler, tenths: -12, initials: 'ab', now: at(7, 10) });
const base = {
  from: '2026-12-05', to: '2026-12-06', kitchen: 'Bob’s "Diner"', units: [cooler], readings: [bad, fixed, other], ticks: [], items: [], scale: 'C', t: tEn,
  language: 'en', rtl: false, formatDate: (k) => k, formatTime: (ms) => clockText(ms, { locale: 'en-GB', hour24: true }),
};

test('the report escapes everything a person typed', () => {
  const html = buildReportHtml(base);
  assert.ok(!html.includes('<script>') && !html.includes('<b>Walk-in'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;') && html.includes('Moved &amp; chilled') && html.includes('Bob’s &quot;Diner&quot;'));
  assert.equal(escapeHtml(`<&>"'`), '&lt;&amp;&gt;&quot;&#39;');
});

test('the report keeps to its dates, shows the recheck and says what it is not', () => {
  const html = buildReportHtml(base);
  assert.ok(html.includes('Rechecked 10:00: 4.5°C'));
  assert.ok(html.includes('<b>2</b>Readings') && html.includes('<b>1</b>Out of range') && html.includes('<b>0</b>No recheck'));
  assert.ok(!html.includes('2026-12-07'));
  assert.ok(html.includes('not an official record'));
  assert.doesNotMatch(html, /complian|certif|HACCP|inspect/i);
});

test('the report sets direction and handles an empty range', () => {
  const html = buildReportHtml({ ...base, rtl: true, language: 'ar', from: '2026-01-01', to: '2026-01-01' });
  assert.ok(html.includes('lang="ar" dir="rtl"'));
  assert.ok(html.includes('No readings yet'));
  assert.ok(buildReportHtml({ ...base, from: '2026-12-07', to: '2026-12-07' }).includes('\u22121.2°C'), 'a real minus sign');
});

test('dates and times on screen: device clock, Latin digits, Gregorian calendar', () => {
  const us = { locale: 'en-US', hour24: false };
  assert.match(clockText(at(5, 14, 5), us), /^2:05\sPM$/);
  assert.equal(clockText(at(5, 14, 5), { locale: 'en-US', hour24: true }), '14:05');
  assert.equal(minuteText(485, { ...us, hour24: true }), '08:05');
  assert.equal(longDate('2026-12-23', us), 'Wednesday, December 23');
  assert.equal(shortDate('2026-12-23', '2026-12-24', us), 'Wed, Dec 23');
  assert.match(shortDate('2025-12-23', '2026-12-24', us), /2025/);
  for (const locale of ['ar-EG', 'fa-IR', 'th-TH', 'my-MM', 'ne-NP', 'mr-IN', 'bn-BD']) {
    const text = fullDate('2026-12-23', { locale, hour24: true });
    assert.ok(text.includes('2026') && text.includes('23'), `${locale}: ${text}`);
  }
  assert.equal(latinDigits('۱۲:۳۰ १२'), '12:30 12');
  assert.equal(nearDay('2026-12-31', '2027-01-01'), 1);
  assert.equal(nearDay('2027-01-01', '2027-01-01'), 0);
  assert.equal(nearDay('2026-12-30', '2027-01-01'), null);
  assert.equal(shortList(['a', 'b', 'c', 'd'], ', '), 'a, b +2');
  assert.equal(shortList(['a'], ', '), 'a');
});
