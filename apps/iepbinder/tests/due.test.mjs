import test from 'node:test';
import assert from 'node:assert/strict';
import { DUE_PRESETS, dueWords, presetDue, presetFor } from '../src/domain/due.ts';

test('each quick due preset counts forward from today', () => {
  assert.equal(presetDue('2026-12-05', 'tomorrow'), '2026-12-06');
  assert.equal(presetDue('2026-12-05', 'week'), '2026-12-12');
  assert.equal(presetDue('2026-12-05', 'twoWeeks'), '2026-12-19');
  assert.equal(presetDue('2026-12-05', 'month'), '2027-01-04');
});

test('presets roll over the month boundary', () => {
  assert.equal(presetDue('2026-12-25', 'month'), '2027-01-24');
  assert.equal(presetDue('2026-12-28', 'week'), '2027-01-04');
});

test('the presets list offers the four labelled choices in order', () => {
  assert.deepEqual(DUE_PRESETS.map((p) => p.id), ['tomorrow', 'week', 'twoWeeks', 'month']);
  assert.deepEqual(DUE_PRESETS.map((p) => p.label), ['Tomorrow', '1 week', '2 weeks', '30 days']);
});

test('presetFor finds the preset that matches the due date', () => {
  assert.equal(presetFor('2026-12-05', '2026-12-06'), 'tomorrow');
  assert.equal(presetFor('2026-12-05', '2026-12-12'), 'week');
  assert.equal(presetFor('2026-12-05', '2026-12-19'), 'twoWeeks');
  assert.equal(presetFor('2026-12-05', '2027-01-04'), 'month');
});

test('presetFor returns null when no preset matches or the date is missing', () => {
  assert.equal(presetFor('2026-12-05', '2026-12-09'), null);
  assert.equal(presetFor('2026-12-05', null), null);
});

test('dueWords describes lateness, today, tomorrow and days ahead', () => {
  assert.equal(dueWords('2026-12-12', '2026-12-17'), '5 days late');
  assert.equal(dueWords('2026-12-16', '2026-12-17'), '1 day late');
  assert.equal(dueWords('2026-12-17', '2026-12-17'), 'Due today');
  assert.equal(dueWords('2026-12-18', '2026-12-17'), 'Due tomorrow');
  assert.equal(dueWords('2026-12-26', '2026-12-17'), 'Due in 9 days');
});

test('dueWords counts correctly across a month boundary', () => {
  assert.equal(dueWords('2027-01-03', '2026-12-28'), 'Due in 6 days');
  assert.equal(dueWords('2026-12-29', '2027-01-02'), '4 days late');
});
