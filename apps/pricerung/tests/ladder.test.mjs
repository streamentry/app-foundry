import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rungGap, rungTops } from '../src/domain/ladder.ts';
import { ageDays, ageText } from '../src/domain/age.ts';

test('gaps are proportional within a ladder', () => {
  const gaps = [30, 60].map((step) => rungGap(step, 90, 100) - rungGap(0, 90, 100));
  assert.ok(Math.abs(gaps[1] - 2 * gaps[0]) < 1e-9);
  assert.ok(rungGap(0, 0, 100) > 0);
});
test('a near tie looks like a near tie, whatever the number of suppliers', () => {
  const drop = (delta) => rungGap(delta, delta, 100) - rungGap(0, delta, 100);
  assert.ok(drop(1) < drop(17) / 10, 'a 1% gap is drawn far smaller than a 17% gap');
  assert.ok(Math.abs(drop(10) - 2 * drop(5)) < 1e-9, 'the same scale on every item');
  assert.equal(drop(80), drop(300), 'a huge gap still fits the screen');
  const inThree = rungGap(1, 20, 100) - rungGap(0, 20, 100);
  assert.ok(Math.abs(inThree - drop(1)) < 1e-9, 'a third supplier 20% up does not change how a 1% gap looks');
});
test('the small ladder uses the same scale, keeps rungs apart and stays inside', () => {
  const tops = (deltas) => rungTops(deltas, 100, 47, 7);
  assert.deepEqual(tops([0]), [0]);
  assert.deepEqual(tops([0, 1]), [0, 7]);
  assert.deepEqual(tops([0, 80]), [0, 47]);
  assert.ok(tops([0, 10])[1] < 24);
  assert.ok(tops(Array.from({ length: 12 }, (_, i) => i)).every((t) => t >= 0 && t <= 47));
  assert.deepEqual(tops([]), []);
});
test('age counts calendar days', () => {
  const late = new Date(2026, 11, 1, 23, 50).getTime();
  assert.equal(ageText(late, new Date(2026, 11, 2, 0, 10).getTime()), 'Yesterday');
  assert.equal(ageDays(late, new Date(2026, 11, 15, 1).getTime()), 14);
  assert.equal(ageText(late, late - 5000), 'Today');
  assert.equal(ageText(late, new Date(2027, 2, 1).getTime()), '3 months old');
});
