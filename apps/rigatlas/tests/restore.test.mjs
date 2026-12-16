import assert from 'node:assert/strict';
import { test } from 'node:test';
import { restorePreview } from '../src/domain/restore.ts';

const items = (n) => Array.from({ length: n }, (_, i) => ({ id: `x${i}` }));

const set = (counts = {}) => ({
  rigs: items(counts.rigs ?? 1),
  components: items(counts.components ?? 2),
  entries: items(counts.entries ?? 3),
  readings: items(counts.readings ?? 4),
  checklist: items(counts.checklist ?? 5),
});

const localIso = (y, m, d) => new Date(y, m - 1, d, 12).toISOString();
const DIFF_TAIL = 'Everything currently in RigAtlas will be replaced. This cannot be undone.';
const HEAD = 'This backup has 1 rig, 2 components, 3 services and 4 meter readings.';

test('restore preview: valid date today, yesterday and N days ago', () => {
  const backup = { ...set(), exportedAt: localIso(2026, 12, 3) };
  assert.equal(
    restorePreview(backup, set(), '2026-12-03'),
    `${HEAD} It was made 3 Dec 2026 (today). ${DIFF_TAIL}`,
  );
  assert.equal(
    restorePreview(backup, set(), '2026-12-04'),
    `${HEAD} It was made 3 Dec 2026 (yesterday). ${DIFF_TAIL}`,
  );
  assert.equal(
    restorePreview(backup, set(), '2026-12-17'),
    `${HEAD} It was made 3 Dec 2026 (14 days ago). ${DIFF_TAIL}`,
  );
});

test('restore preview: invalid or empty exportedAt', () => {
  for (const exportedAt of ['', 'not a date']) {
    assert.equal(
      restorePreview({ ...set(), exportedAt }, set(), '2026-12-17'),
      `${HEAD} Its date is unknown. ${DIFF_TAIL}`,
    );
  }
});

test('restore preview: equal counts give no difference sentence', () => {
  const backup = { ...set(), exportedAt: localIso(2026, 12, 3) };
  const out = restorePreview(backup, set(), '2026-12-17');
  assert.ok(!out.includes('This device has'));
});

test('restore preview: one larger category uses singular noun', () => {
  const backup = { ...set(), exportedAt: localIso(2026, 12, 3) };
  const out = restorePreview(backup, set({ entries: 4 }), '2026-12-17');
  assert.ok(out.includes('This device has 1 more service entry than the backup.'));
  assert.ok(!out.includes('service entries'));
});

test('restore preview: several larger categories use plural nouns and and-joins', () => {
  const backup = { ...set(), exportedAt: localIso(2026, 12, 3) };
  const out = restorePreview(backup, set({ rigs: 2, components: 4, entries: 9, readings: 5, checklist: 6 }), '2026-12-17');
  assert.ok(out.includes(
    'This device has 1 more rig, 2 more components, 6 more service entries, 1 more meter reading and 1 more checklist item than the backup.',
  ));
  const two = restorePreview(backup, set({ components: 3, entries: 5 }), '2026-12-17');
  assert.ok(two.includes('This device has 1 more component and 2 more service entries than the backup.'));
});

test('restore preview: never uses lost or lose', () => {
  const backup = { ...set(), exportedAt: 'bad' };
  const out = restorePreview(backup, set({ rigs: 9, components: 9, entries: 9, readings: 9, checklist: 9 }), '2026-12-17');
  assert.ok(!/\blos(t|e)\b/i.test(out));
});
