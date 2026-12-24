import assert from 'node:assert/strict';
import { test } from 'node:test';
import { figureGrowth, textGrowth } from '../src/domain/growth.ts';
import { isStrayTap } from '../src/domain/tap.ts';
import { dark, light } from '../src/ui/palette.ts';

const lum = (hex) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const TEXT = [
  ['ink', 'steel'],
  ['ink', 'label'],
  ['ink', 'press'],
  ['onInk', 'ink'],
  ['faded', 'steel'],
  ['faded', 'label'],
  ['onSticker', 'sticker'],
  ['onPull', 'pull'],
  ...['blue', 'mark', 'pull'].flatMap((c) => [
    [c, 'steel'],
    [c, 'label'],
    [c, `${c}Wash`],
    ['ink', `${c}Wash`],
  ]),
];
// Shapes that carry meaning without text: chart bars, the date band of a label, the sticker's edge.
const SHAPES = [
  ['rail', 'label'],
  ['rail', 'steel'],
  ['blue', 'label'],
  ['pull', 'label'],
  ['mark', 'label'],
];

for (const [name, p] of [
  ['light', light],
  ['dark', dark],
]) {
  test(`${name}: text is at least 4.5:1`, () => {
    for (const [fg, bg] of TEXT)
      assert.ok(ratio(p[fg], p[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(p[fg], p[bg]).toFixed(2)}`);
  });
  test(`${name}: bars and bands are at least 3:1, hairlines 1.3:1`, () => {
    for (const [fg, bg] of SHAPES)
      assert.ok(ratio(p[fg], p[bg]) >= 3, `${fg} on ${bg}: ${ratio(p[fg], p[bg]).toFixed(2)}`);
    assert.ok(ratio(p.rule, p.label) >= 1.3);
  });
}

test('text follows the phone up to a limit that keeps the order of importance', () => {
  assert.ok(textGrowth(16) >= 2);
  assert.ok(figureGrowth(64) < figureGrowth(22));
});

test('the second half of a double tap does not reach the screen behind', () => {
  assert.equal(isStrayTap(1000, 1300), true);
  assert.equal(isStrayTap(1000, 1700), false);
});
