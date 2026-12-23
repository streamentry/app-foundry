import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rungGap } from '../src/domain/ladder.ts';
import { ageDays, ageText } from '../src/domain/age.ts';

test('gaps are proportional and the whole ladder keeps one fixed span', () => {
  const gaps = [30, 60].map((s) => rungGap(s, 90) - rungGap(0, 90));
  assert.ok(Math.abs(gaps[1] - 2 * gaps[0]) < 1e-9);
  assert.equal(gaps[0] + gaps[1], rungGap(90, 90) - rungGap(0, 90));
  assert.ok(rungGap(0, 0) > 0);
});
test('age counts calendar days', () => {
  const late = new Date(2026, 11, 1, 23, 50).getTime();
  assert.equal(ageText(late, new Date(2026, 11, 2, 0, 10).getTime()), 'Yesterday');
  assert.equal(ageDays(late, new Date(2026, 11, 15, 1).getTime()), 14);
  assert.equal(ageText(late, late - 5000), 'Today');
  assert.equal(ageText(late, new Date(2027, 2, 1).getTime()), '3 months old');
});
