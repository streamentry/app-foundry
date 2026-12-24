import assert from 'node:assert/strict';
import { test } from 'node:test';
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
  ['ink', 'paper'],
  ['ink', 'sheet'],
  ['ink', 'press'],
  ['onInk', 'ink'],
  ['faded', 'paper'],
  ['faded', 'sheet'],
  ['onLeaf', 'leaf'],
  ...['leaf', 'tag', 'cull'].flatMap((c) => [
    [c, 'paper'],
    [c, 'sheet'],
    [c, `${c}Wash`],
    ['ink', `${c}Wash`],
  ]),
];
// Shapes that carry meaning without text: bed outlines, furrows and the filled part of a strip.
const SHAPES = [
  ['soil', 'sheet'],
  ['soil', 'paper'],
  ['leaf', 'soilWash'],
  ['rule', 'sheet'],
];

for (const [name, p] of [
  ['light', light],
  ['dark', dark],
]) {
  test(`${name}: text is at least 4.5:1`, () => {
    for (const [fg, bg] of TEXT) {
      assert.ok(ratio(p[fg], p[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(p[fg], p[bg]).toFixed(2)}`);
    }
  });
  test(`${name}: strips and outlines are at least 3:1, hairlines 1.3:1`, () => {
    for (const [fg, bg] of SHAPES.slice(0, 3)) {
      assert.ok(ratio(p[fg], p[bg]) >= 3, `${fg} on ${bg}: ${ratio(p[fg], p[bg]).toFixed(2)}`);
    }
    assert.ok(ratio(p.rule, p.sheet) >= 1.3);
  });
}
