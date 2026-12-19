import assert from 'node:assert/strict';
import { test } from 'node:test';
import { restorePreview } from '../src/domain/restore.ts';

const items = (n) => Array.from({ length: n }, () => ({}));
const backup = (exportedAt, certs, cycles, entries) => ({
  exportedAt,
  certifications: items(certs),
  cycles: items(cycles),
  entries: items(entries),
});
const now = { certifications: 1, cycles: 1, entries: 12 };

test('restorePreview states backup and current counts with plurals', () => {
  const p = restorePreview(now, backup('2026-12-04T10:20:30.000Z', 2, 3, 40));
  assert.equal(
    p.message,
    'Backup saved 4 December 2026: 2 certifications, 3 cycles, 40 credit entries.\n'
      + 'On this device now: 1 certification, 1 cycle, 12 credit entries.\n'
      + 'Everything on this device will be replaced. This cannot be undone.',
  );
});

test('restorePreview uses singular nouns for exactly one of each', () => {
  const p = restorePreview({ certifications: 1, cycles: 1, entries: 1 }, backup('2026-01-09T00:00:00.000Z', 1, 1, 1));
  assert.match(p.message, /^Backup saved 9 January 2026: 1 certification, 1 cycle, 1 credit entry\./);
  assert.match(p.message, /On this device now: 1 certification, 1 cycle, 1 credit entry\./);
});

test('restorePreview uses plural nouns for zero', () => {
  const p = restorePreview({ certifications: 0, cycles: 0, entries: 0 }, backup('2026-03-01T00:00:00.000Z', 0, 0, 0));
  assert.match(p.message, /0 certifications, 0 cycles, 0 credit entries\./);
});

test('restorePreview says date unknown for missing or malformed exportedAt', () => {
  for (const exportedAt of ['', 'not a date', '2026-2-03T00:00:00Z', '2027-02-29T00:00:00.000Z']) {
    const p = restorePreview(now, backup(exportedAt, 1, 1, 1));
    assert.ok(p.message.includes('date unknown'), `expected date unknown for ${JSON.stringify(exportedAt)}`);
    assert.ok(p.message.startsWith('Backup, date unknown: '));
  }
});

test('restorePreview flags fewer backup entries only when strictly fewer', () => {
  const fewer = restorePreview({ certifications: 1, cycles: 1, entries: 12 }, backup('2026-12-04T00:00:00.000Z', 1, 1, 11));
  assert.equal(fewer.fewerEntries, true);
  assert.ok(fewer.message.includes('This backup has fewer credit entries than this device.\n'));

  const equal = restorePreview({ certifications: 1, cycles: 1, entries: 12 }, backup('2026-12-04T00:00:00.000Z', 1, 1, 12));
  assert.equal(equal.fewerEntries, false);
  assert.ok(!equal.message.includes('fewer credit entries'));

  const more = restorePreview({ certifications: 1, cycles: 1, entries: 12 }, backup('2026-12-04T00:00:00.000Z', 1, 1, 40));
  assert.equal(more.fewerEntries, false);
});

test('restorePreview always ends with the irreversible warning', () => {
  const cases = [
    restorePreview(now, backup('2026-12-04T00:00:00.000Z', 2, 3, 40)),
    restorePreview(now, backup('', 0, 0, 0)),
    restorePreview(now, backup('2026-12-04T00:00:00.000Z', 1, 1, 1)),
  ];
  for (const p of cases) assert.ok(p.message.endsWith('This cannot be undone.'));
});
