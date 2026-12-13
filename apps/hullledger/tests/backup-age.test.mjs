import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backupAgeText } from '../src/domain/backup-age.ts';

const TODAY = '2026-12-13';

test('no stamp says no backup has been made', () => {
  assert.equal(backupAgeText(null, TODAY), 'No backup file made on this device yet.');
});

test('an invalid stamp is treated as no backup', () => {
  assert.equal(backupAgeText('13/12/2026', TODAY), 'No backup file made on this device yet.');
  assert.equal(backupAgeText('2026-02-30', TODAY), 'No backup file made on this device yet.');
});

test('a backup made today', () => {
  assert.equal(backupAgeText(TODAY, TODAY), 'Last backup file made today (2026-12-13).');
});

test('a backup made yesterday', () => {
  assert.equal(backupAgeText('2026-12-12', TODAY), 'Last backup file made yesterday (2026-12-12).');
});

test('a backup made 12 days ago', () => {
  assert.equal(backupAgeText('2026-12-01', TODAY), 'Last backup file made 2026-12-01 · 12 days ago.');
});
