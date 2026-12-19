import test from 'node:test';
import assert from 'node:assert/strict';
import { STALE_AFTER_DAYS, backupAge, backupWords } from '../src/domain/backupAge.ts';

const TODAY = '2026-12-17';

test('the stale threshold is 90 days', () => {
  assert.equal(STALE_AFTER_DAYS, 90);
});

test('no date, or a malformed or impossible date, means no backup yet', () => {
  assert.deepEqual(backupAge(null, TODAY), { state: 'never', days: 0 });
  assert.deepEqual(backupAge('2026-13-40', TODAY), { state: 'never', days: 0 });
  assert.deepEqual(backupAge('2026-02-30', TODAY), { state: 'never', days: 0 });
  assert.deepEqual(backupAge('abc', TODAY), { state: 'never', days: 0 });
});

test('the same day is recent with zero days', () => {
  assert.deepEqual(backupAge(TODAY, TODAY), { state: 'recent', days: 0 });
});

test('exactly 90 days is still recent, 91 days is stale', () => {
  assert.deepEqual(backupAge('2026-09-18', TODAY), { state: 'recent', days: 90 });
  assert.deepEqual(backupAge('2026-09-17', TODAY), { state: 'stale', days: 91 });
});

test('day counts cross a year boundary', () => {
  assert.deepEqual(backupAge('2026-12-31', '2027-01-01'), { state: 'recent', days: 1 });
});

test('day counts include a leap day', () => {
  assert.deepEqual(backupAge('2028-02-28', '2028-03-01'), { state: 'recent', days: 2 });
});

test('a backup dated after today clamps to zero and is recent', () => {
  assert.deepEqual(backupAge('2026-12-20', TODAY), { state: 'recent', days: 0 });
});

test('status sentences match each state', () => {
  assert.equal(backupWords({ state: 'never', days: 0 }, ''), 'No backup file yet');
  assert.equal(backupWords({ state: 'recent', days: 3 }, '14 Dec 2026'), 'Backup file made 14 Dec 2026');
  assert.equal(backupWords({ state: 'stale', days: 91 }, '17 Sept 2026'), 'Last backup file is over 90 days old (17 Sept 2026)');
});
