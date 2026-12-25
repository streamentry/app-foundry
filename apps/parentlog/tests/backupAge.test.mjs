import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

const NOW = '2026-12-26T12:00:00.000Z';
const daysBefore = (n) => new Date(Date.parse(NOW) - n * 86_400_000).toISOString();

test('no backup yet is stale only when there are entries', () => {
  assert.deepEqual(d.backupAge(null, NOW, 3), { words: 'No backup file yet', stale: true });
  assert.deepEqual(d.backupAge(null, NOW, 0), { words: 'No backup file yet', stale: false });
});

test('a backup made today or yesterday reads naturally and is not stale', () => {
  assert.deepEqual(d.backupAge('2026-12-26T01:00:00.000Z', NOW, 5), { words: 'Backup file made today', stale: false });
  assert.deepEqual(d.backupAge(daysBefore(1), NOW, 5), { words: 'Backup file made yesterday', stale: false });
});

test('the stale threshold is strictly more than 30 whole days', () => {
  assert.equal(d.BACKUP_STALE_DAYS, 30);
  assert.deepEqual(d.backupAge(daysBefore(30), NOW, 5), { words: 'Backup file made 30 days ago', stale: false });
  assert.deepEqual(d.backupAge(daysBefore(31), NOW, 5), { words: 'Backup file made 31 days ago', stale: true });
  assert.equal(d.backupAge(daysBefore(31), NOW, 0).stale, false);
});

test('a timestamp in the future counts as today', () => {
  assert.deepEqual(d.backupAge('2026-12-30T00:00:00.000Z', NOW, 2), { words: 'Backup file made today', stale: false });
});

test('an unparsable timestamp is treated as no backup', () => {
  assert.deepEqual(d.backupAge('not a date', NOW, 4), { words: 'No backup file yet', stale: true });
});
