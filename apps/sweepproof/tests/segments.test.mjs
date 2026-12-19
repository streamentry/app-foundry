import assert from 'node:assert/strict';
import { test } from 'node:test';
import { segmentsLabel, visitSegments } from '../src/domain/segments.ts';

const counts = (done, skipped, issues, pending) => ({ done, skipped, issues, pending });

test('awkward three-way split gives the leftover point to the earliest kind', () => {
  assert.deepEqual(visitSegments(counts(1, 1, 1, 0)), [
    { kind: 'done', count: 1, percent: 34 },
    { kind: 'skipped', count: 1, percent: 33 },
    { kind: 'issue', count: 1, percent: 33 },
  ]);
});

test('largest remainder decides which kind gets the extra point', () => {
  assert.deepEqual(visitSegments(counts(1, 2, 0, 0)), [
    { kind: 'done', count: 1, percent: 33 },
    { kind: 'skipped', count: 2, percent: 67 },
  ]);
});

test('percents are integers that always sum to exactly 100', () => {
  const cases = [counts(1, 1, 1, 1), counts(7, 3, 2, 9), counts(0, 1, 2, 4), counts(13, 0, 0, 5), counts(999, 1, 1, 1), counts(2, 5, 11, 3)];
  for (const c of cases) {
    const segments = visitSegments(c);
    assert.equal(segments.reduce((sum, s) => sum + s.percent, 0), 100, JSON.stringify(c));
    for (const s of segments) {
      assert.ok(Number.isInteger(s.percent) && s.percent >= 0, JSON.stringify(s));
    }
  }
});

test('zero counts are omitted and the order is done, skipped, issue, pending', () => {
  assert.deepEqual(visitSegments(counts(4, 0, 0, 5)).map((s) => s.kind), ['done', 'pending']);
  assert.deepEqual(visitSegments(counts(0, 2, 1, 1)).map((s) => s.kind), ['skipped', 'issue', 'pending']);
});

test('no counts gives no segments', () => {
  assert.deepEqual(visitSegments(counts(0, 0, 0, 0)), []);
});

test('a single kind fills the whole bar', () => {
  assert.deepEqual(visitSegments(counts(0, 0, 7, 0)), [{ kind: 'issue', count: 7, percent: 100 }]);
});

test('label names every count, with singular issue for one', () => {
  assert.equal(segmentsLabel(counts(4, 1, 0, 5)), '4 done, 1 skipped, 0 issues, 5 not marked');
  assert.equal(segmentsLabel(counts(1, 0, 1, 0)), '1 done, 0 skipped, 1 issue, 0 not marked');
  assert.equal(segmentsLabel(counts(0, 0, 0, 0)), '0 done, 0 skipped, 0 issues, 0 not marked');
});
