import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBackup } from '../src/domain/exporting.ts';
import { restoreMessage, restorePreview } from '../src/domain/restore.ts';
import { entry, kit, oil, paint, reading, sloop, vessel } from './fixtures.mjs';

const TODAY = '2026-12-17';
const EMPTY = { vessels: [], readings: [], items: [], entries: [], equipment: [], checklist: [] };
const full = () => ({
  vessels: [vessel, sloop],
  readings: [reading('r1', '2026-05-01', 120)],
  items: [oil, paint],
  entries: [entry('e1', 'i1', '2026-04-01', 100)],
  equipment: [kit('q1', '2027-06-01')],
  checklist: [],
});
const backupAt = (exportedAt, records = full()) => makeBackup(records, new Date(exportedAt));
const SUMMARY = 'It has 2 vessels, 1 logged service, 1 meter reading and 1 equipment date.';
const REPLACE = 'Everything currently in HullLedger will be replaced. This cannot be undone.';

test('a backup made today says so', () => {
  const backup = backupAt(new Date(2026, 11, 17, 9).toISOString());
  const preview = restorePreview(backup, full(), TODAY);
  assert.equal(preview.madeOn, '2026-12-17');
  assert.equal(preview.ageDays, 0);
  assert.equal(restoreMessage(backup, preview), `Backup made 2026-12-17 (today). ${SUMMARY} ${REPLACE}`);
});

test('a backup 289 days old shows its age in days', () => {
  const backup = backupAt(new Date(2026, 2, 3, 12).toISOString());
  const preview = restorePreview(backup, full(), TODAY);
  assert.equal(preview.ageDays, 289);
  assert.equal(restoreMessage(backup, preview), `Backup made 2026-03-03 (289 days ago). ${SUMMARY} ${REPLACE}`);
});

test('a device with more entries lists the loss', () => {
  const backup = backupAt('2026-12-01T12:00:00');
  const current = { ...full(), entries: [entry('e1', 'i1', '2026-04-01', 100), entry('e2', 'i1', '2026-05-01', 150)] };
  const preview = restorePreview(backup, current, TODAY);
  assert.deepEqual(preview.losses, [{ noun: 'logged service', count: 1 }]);
  assert.equal(
    restoreMessage(backup, preview),
    `Backup made 2026-12-01 (16 days ago). ${SUMMARY} This device has 1 logged service more than the backup. ${REPLACE}`,
  );
});

test('an empty device has no losses', () => {
  const backup = backupAt('2026-12-01T12:00:00');
  const preview = restorePreview(backup, EMPTY, TODAY);
  assert.deepEqual(preview.losses, []);
  assert.equal(restoreMessage(backup, preview), `Backup made 2026-12-01 (16 days ago). ${SUMMARY} ${REPLACE}`);
});

test('an invalid exportedAt reports an unknown backup date', () => {
  const backup = { ...backupAt('2026-12-01T12:00:00'), exportedAt: 'not a date' };
  const preview = restorePreview(backup, full(), TODAY);
  assert.equal(preview.madeOn, null);
  assert.equal(preview.ageDays, null);
  assert.equal(restoreMessage(backup, preview), `Backup date unknown. ${SUMMARY} ${REPLACE}`);
});

test('several losses are joined with commas and "and"', () => {
  const backup = backupAt('2026-12-01T12:00:00', EMPTY);
  const current = { ...full(), entries: [entry('e1', 'i1', '2026-04-01', 100), entry('e2', 'i1', '2026-05-01', 150)] };
  const preview = restorePreview(backup, current, TODAY);
  assert.deepEqual(preview.losses, [
    { noun: 'vessel', count: 2 },
    { noun: 'service item', count: 2 },
    { noun: 'logged service', count: 2 },
    { noun: 'meter reading', count: 1 },
    { noun: 'equipment date', count: 1 },
  ]);
  assert.ok(restoreMessage(backup, preview).includes(
    'This device has 2 vessels, 2 service items, 2 logged services, 1 meter reading and 1 equipment date more than the backup.',
  ));
});

test('two losses are joined with a single "and"', () => {
  const backup = backupAt('2026-12-01T12:00:00');
  const current = {
    ...full(),
    readings: [reading('r1', '2026-05-01', 120), reading('r2', '2026-06-01', 130)],
    equipment: [kit('q1', '2027-06-01'), kit('q2', '2027-07-01')],
  };
  assert.ok(restoreMessage(backup, restorePreview(backup, current, TODAY)).includes(
    'This device has 1 meter reading and 1 equipment date more than the backup.',
  ));
});

test('the message always warns that the change cannot be undone', () => {
  const backup = backupAt('2026-12-01T12:00:00');
  assert.ok(restoreMessage(backup, restorePreview(backup, full(), TODAY)).includes('cannot be undone'));
});
