import assert from 'node:assert/strict';
import test from 'node:test';
import { figureGrowth, iconGrowth, isLargeText, textGrowth } from '../src/domain/growth.ts';

test('a figure already printed large grows less than body text', () => {
  assert.equal(figureGrowth(19), 2.2);
  assert.equal(figureGrowth(25), 2.2);
  assert.ok(Math.abs(34 * figureGrowth(34) - 56) < 0.01, 'the title stops at 56');
  assert.equal(figureGrowth(52), 1.3);
});

test('a bigger figure never ends up smaller than a lesser one at full growth', () => {
  const full = [19, 21, 25, 28, 30, 31, 34, 52].map((s) => s * figureGrowth(s));
  full.reduce((last, next) => { assert.ok(next >= last - 0.01, `${last} then ${next}`); return next; });
});

test('icons follow the text size to twice their own and never shrink', () => {
  assert.equal(iconGrowth(0.8), 1);
  assert.equal(iconGrowth(1.35), 1.35);
  assert.equal(iconGrowth(3.1), 2);
});

test('rows stack only at the accessibility text sizes', () => {
  assert.equal(isLargeText(1), false);
  assert.equal(isLargeText(1.35), false);
  assert.equal(isLargeText(1.6), true);
});

test('text always reaches at least twice its size, and small print never outgrows a name', () => {
  const full = [14, 15, 16, 17, 18, 19].map((s) => s * textGrowth(s));
  for (const s of [14, 15, 16, 17, 18, 19, 20]) assert.ok(textGrowth(s) >= 2, `${s}`);
  full.reduce((last, next) => { assert.ok(next >= last - 0.01, `${last} then ${next}`); return next; });
});
