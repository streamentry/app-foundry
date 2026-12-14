import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDay, formatDayRelative, relativeDays } from '../src/domain/dates.ts';

test('relativeDays covers all five branches', () => {
  assert.equal(relativeDays('2026-12-14', '2026-12-14'), 'today');
  assert.equal(relativeDays('2026-12-13', '2026-12-14'), 'yesterday');
  assert.equal(relativeDays('2026-12-04', '2026-12-14'), '10 days ago');
  assert.equal(relativeDays('2026-12-15', '2026-12-14'), 'tomorrow');
  assert.equal(relativeDays('2026-12-17', '2026-12-14'), 'in 3 days');
});

test('relativeDays works across a month end and a leap day', () => {
  assert.equal(relativeDays('2028-02-28', '2028-03-01'), '2 days ago');
  assert.equal(relativeDays('2028-02-29', '2028-03-01'), 'yesterday');
  assert.equal(relativeDays('2028-03-01', '2028-02-28'), 'in 2 days');
  assert.equal(relativeDays('2027-12-31', '2028-01-01'), 'yesterday');
});

test('formatDay omits the year when it matches today', () => {
  for (const locale of ['en-GB', 'en-US']) {
    const label = formatDay('2026-12-04', '2026-12-14', locale);
    assert.match(label, /\b4\b/, locale);
    assert.equal(label.includes('2026'), false, locale);
  }
});

test('formatDay includes the year when it differs from today', () => {
  for (const locale of ['en-GB', 'en-US']) {
    const label = formatDay('2025-12-04', '2026-12-14', locale);
    assert.match(label, /\b4\b/, locale);
    assert.ok(label.includes('2025'), locale);
  }
});

test('formatDay rejects an invalid key by falling back to the input text', () => {
  assert.equal(formatDay('not-a-date', '2026-12-14', 'en-GB'), 'not-a-date');
});

test('formatDayRelative joins the day and the relative label with a middle dot', () => {
  const label = formatDayRelative('2026-12-04', '2026-12-14', 'en-GB');
  assert.ok(label.includes(' · '));
  assert.ok(label.endsWith(' · 10 days ago'));
  assert.ok(label.startsWith(formatDay('2026-12-04', '2026-12-14', 'en-GB')));
});
