import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backupAgeText, LAST_BACKUP_KEY } from '../src/domain/backup-age.ts';

const NONE = 'No backup file made on this device yet.';

test('backup age: no stamp or an invalid stamp', () => {
  assert.equal(LAST_BACKUP_KEY, 'last-backup-made');
  assert.equal(backupAgeText(null, '2026-12-13'), NONE);
  assert.equal(backupAgeText('garbage', '2026-12-13'), NONE);
  assert.equal(backupAgeText('2026-13-40', '2026-12-13'), NONE);
});

test('backup age: today, future stamp, yesterday', () => {
  assert.equal(backupAgeText('2026-12-13', '2026-12-13'), 'Last backup file made today (2026-12-13).');
  assert.equal(backupAgeText('2026-12-20', '2026-12-13'), 'Last backup file made today (2026-12-20).');
  assert.equal(backupAgeText('2026-12-12', '2026-12-13'), 'Last backup file made yesterday (2026-12-12).');
});

test('backup age: days ago, including across a month boundary', () => {
  assert.equal(backupAgeText('2026-12-03', '2026-12-13'), 'Last backup file made 2026-12-03 · 10 days ago.');
  assert.equal(backupAgeText('2026-11-25', '2026-12-05'), 'Last backup file made 2026-11-25 · 10 days ago.');
  assert.equal(backupAgeText('2026-02-20', '2026-03-02'), 'Last backup file made 2026-02-20 · 10 days ago.');
});
