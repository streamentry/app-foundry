import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BACKUP_NUDGE_DAYS, backupDue, daysSince, oldestVisitStart } from '../src/domain/backupDue.ts';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 18, 12, 0, 0);

test('nudge window is 14 days', () => {
  assert.equal(BACKUP_NUDGE_DAYS, 14);
});

test('no visits is never due', () => {
  assert.equal(backupDue(null, NOW, null), false);
  assert.equal(backupDue(NOW - 400 * DAY, NOW, null), false);
});

test('never backed up: due 14 days after the oldest visit, not on day one', () => {
  assert.equal(backupDue(null, NOW, NOW - DAY), false);
  assert.equal(backupDue(null, NOW, NOW - 14 * DAY), true);
});

test('oldest visit start', () => {
  assert.equal(oldestVisitStart([]), null);
  assert.equal(oldestVisitStart([{ startedAt: 5 }, { startedAt: 2 }, { startedAt: 9 }]), 2);
});

test('13 days 23 hours is not due', () => {
  assert.equal(backupDue(NOW - (14 * DAY - 3_600_000), NOW, NOW - 400 * DAY), false);
});

test('exactly 14 days is due', () => {
  assert.equal(backupDue(NOW - 14 * DAY, NOW, NOW - 400 * DAY), true);
});

test('a backup timestamp in the future is not due', () => {
  assert.equal(backupDue(NOW + DAY, NOW, NOW - 400 * DAY), false);
});

test('a backup made just now is not due', () => {
  assert.equal(backupDue(NOW, NOW, NOW - 400 * DAY), false);
});

test('daysSince floors to whole days', () => {
  assert.equal(daysSince(NOW - (3 * DAY + 23 * 3_600_000), NOW), 3);
  assert.equal(daysSince(NOW - 14 * DAY, NOW), 14);
  assert.equal(daysSince(NOW, NOW), 0);
});

test('daysSince never goes negative', () => {
  assert.equal(daysSince(NOW + 5 * DAY, NOW), 0);
});
