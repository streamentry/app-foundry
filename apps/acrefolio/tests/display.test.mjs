import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dueProgress, recentContractors, savedAnnouncement, spokenDate, workDateError } from '../src/domain/display.ts';

test('spokenDate reads dates in full English', () => {
  assert.equal(spokenDate('2029-12-04'), '4 December 2029');
  assert.equal(spokenDate('2026-01-31'), '31 January 2026');
  assert.throws(() => spokenDate('2026-02-30'), RangeError);
});

test('dueProgress is null without both dates or a positive interval', () => {
  assert.equal(dueProgress(null, '2026-01-11', '2026-01-06'), null);
  assert.equal(dueProgress('2026-01-01', null, '2026-01-06'), null);
  assert.equal(dueProgress('2026-01-01', '2026-01-01', '2026-01-01'), null);
});

test('dueProgress is the elapsed fraction, clamped to 0 to 1', () => {
  assert.equal(dueProgress('2026-01-01', '2026-01-11', '2026-01-06'), 0.5);
  assert.equal(dueProgress('2026-01-01', '2026-01-11', '2025-12-25'), 0);
  assert.equal(dueProgress('2026-01-01', '2026-01-11', '2026-02-01'), 1);
});

test('recentContractors lists this system first, newest first, without duplicates', () => {
  const entries = [
    { id: 'a1', systemId: 'sys-a', date: '2026-01-05', contractor: 'Old Pumping Co' },
    { id: 'b1', systemId: 'sys-b', date: '2026-06-01', contractor: 'Other Wells' },
    { id: 'a2', systemId: 'sys-a', date: '2026-03-01', contractor: '  Rapid Septic  ' },
    { id: 'a3', systemId: 'sys-a', date: '2026-03-01', contractor: 'rapid septic' },
    { id: 'a4', systemId: 'sys-a', date: '2026-04-01', contractor: '   ' },
    { id: 'b2', systemId: 'sys-b', date: '2026-07-01', contractor: 'Newest Elsewhere' },
  ];
  assert.deepEqual(recentContractors(entries, 'sys-a'), [
    'rapid septic',
    'Old Pumping Co',
    'Newest Elsewhere',
    'Other Wells',
  ]);
});

test('recentContractors breaks date ties by id descending and respects the limit', () => {
  const entries = [
    { id: 'x1', systemId: 'sys-a', date: '2026-02-01', contractor: 'First' },
    { id: 'x2', systemId: 'sys-a', date: '2026-02-01', contractor: 'Second' },
    { id: 'x3', systemId: 'sys-a', date: '2026-02-01', contractor: 'Third' },
  ];
  assert.deepEqual(recentContractors(entries, 'sys-a', 2), ['Third', 'Second']);
  assert.deepEqual(recentContractors([], 'sys-a'), []);
});

test('savedAnnouncement reads the next due date after save or delete', () => {
  assert.equal(savedAnnouncement('saved', '2027-03-09'), 'Service saved. Next due 9 March 2027.');
  assert.equal(savedAnnouncement('saved', null), 'Service saved. No next due date set.');
  assert.equal(savedAnnouncement('deleted', '2027-03-09'), 'Service deleted. Next due 9 March 2027.');
  assert.equal(savedAnnouncement('deleted', null), 'Service deleted. No next due date set.');
});

test('workDateError rejects only dates after today', () => {
  assert.equal(workDateError('2026-12-15', '2026-12-15'), null);
  assert.equal(workDateError('2026-01-01', '2026-12-15'), null);
  assert.equal(workDateError('2026-12-16', '2026-12-15'), "The work date can't be in the future.");
});
