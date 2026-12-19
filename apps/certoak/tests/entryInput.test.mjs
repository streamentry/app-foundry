import assert from 'node:assert/strict';
import { test } from 'node:test';
import { creditsText, parseCredits } from '../src/domain/certs.ts';
import { CREDIT_PRESETS, recentActivities, stepCreditsText } from '../src/domain/entryInput.ts';

test('every credit preset formats to the text creditsText gives and parses back', () => {
  for (const preset of CREDIT_PRESETS) {
    const text = creditsText(preset);
    assert.equal(stepCreditsText(text, 0), text);
    assert.equal(parseCredits(text), preset);
  }
});

test('stepping from blank text by one quarter gives 0.25', () => {
  assert.equal(stepCreditsText('', 1), '0.25');
});

test('stepping moves in quarter credits in both directions', () => {
  assert.equal(stepCreditsText('1.5', 1), '1.75');
  assert.equal(stepCreditsText('1.5', -1), '1.25');
  assert.equal(stepCreditsText('1.5', 4), '2.5');
});

test('unparsable text counts as zero before the step', () => {
  assert.equal(stepCreditsText('abc', 4), '1');
  assert.equal(stepCreditsText('1.1', 4), '1');
});

test('stepping never goes below 0.25 credits', () => {
  assert.equal(stepCreditsText('0.25', -1), '0.25');
  assert.equal(stepCreditsText('', -4), '0.25');
});

test('stepping clamps at the maximum of 9999.75 credits', () => {
  assert.equal(stepCreditsText('9999.75', 4), '9999.75');
  assert.equal(stepCreditsText('9999.5', 1), '9999.75');
});

const entries = [
  { id: 'cr_1', certId: 'c1', date: '2026-01-05', title: 'Kubernetes basics', provider: 'Acme', category: 'training' },
  { id: 'cr_2', certId: 'c1', date: '2026-03-01', title: 'Cloud security', provider: 'Globex', category: 'webinar' },
  { id: 'cr_3', certId: 'c1', date: '2026-03-01', title: 'cloud SECURITY ', provider: ' globex', category: 'webinar' },
  { id: 'cr_4', certId: 'c1', date: '2026-02-10', title: '   ', provider: 'Nobody', category: 'other' },
  { id: 'cr_5', certId: 'c2', date: '2026-04-01', title: 'Other cert course', provider: '', category: 'selfStudy' },
  { id: 'cr_6', certId: 'c1', date: '2025-12-20', title: 'Old talk', provider: '', category: 'teaching' },
  { id: 'cr_7', certId: 'c1', date: '2026-02-01', title: 'Mid course', provider: 'Acme', category: 'training' },
];

test('recentActivities returns only the given certification, newest first', () => {
  const result = recentActivities(entries, 'c1');
  assert.deepEqual(result.map((r) => r.title), ['cloud SECURITY', 'Mid course', 'Kubernetes basics', 'Old talk']);
});

test('recentActivities keeps the newest of same-day ties by id descending and trims values', () => {
  const [first] = recentActivities(entries, 'c1');
  assert.deepEqual(first, { title: 'cloud SECURITY', provider: 'globex', category: 'webinar' });
});

test('recentActivities treats title and provider case-insensitively as distinct keys', () => {
  const result = recentActivities(entries, 'c1');
  assert.equal(result.filter((r) => r.title.toLowerCase() === 'cloud security').length, 1);
  const sameTitleOtherProvider = [
    { id: 'a', certId: 'c', date: '2026-01-02', title: 'Course', provider: 'X', category: 'training' },
    { id: 'b', certId: 'c', date: '2026-01-01', title: 'course', provider: 'Y', category: 'training' },
  ];
  assert.equal(recentActivities(sameTitleOtherProvider, 'c').length, 2);
});

test('recentActivities skips blank titles', () => {
  assert.equal(recentActivities(entries, 'c1').some((r) => r.title === ''), false);
});

test('recentActivities respects the limit', () => {
  assert.equal(recentActivities(entries, 'c1', 2).length, 2);
  assert.equal(recentActivities(entries, 'c1').length, 4);
  assert.deepEqual(recentActivities(entries, 'c1', 0), []);
});

test('recentActivities returns nothing for an unknown certification', () => {
  assert.deepEqual(recentActivities(entries, 'missing'), []);
});

test('recentActivities does not mutate its input', () => {
  const snapshot = structuredClone(entries);
  recentActivities(entries, 'c1');
  assert.deepEqual(entries, snapshot);
});
