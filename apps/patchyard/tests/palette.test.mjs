import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SWATCHES } from '../src/core/plan.ts';
import { dark, fabricColors, light } from '../src/ui/palette.ts';

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const TEXT = [
  ['ink', 'ground'],
  ['ink', 'panel'],
  ['ink', 'press'],
  ['soft', 'ground'],
  ['soft', 'panel'],
  ['marker', 'ground'],
  ['marker', 'panel'],
  ['onMarker', 'marker'],
  ['done', 'panel'],
  ['done', 'ground'],
  ['onMat', 'mat'],
  ['alert', 'ground'],
  ['alert', 'panel'],
];

for (const [name, p] of [
  ['light', light],
  ['dark', dark],
]) {
  test(`${name}: text pairs reach 4.5:1`, () => {
    for (const [fg, bg] of TEXT)
      assert.ok(ratio(p[fg], p[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(p[fg], p[bg]).toFixed(2)}`);
  });
  test(`${name}: control edges reach 3:1`, () => {
    assert.ok(ratio(p.edge, p.panel) >= 3, `edge ${ratio(p.edge, p.panel).toFixed(2)}`);
  });
}

test('every swatch has a color whose letter reaches 4.5:1', () => {
  for (const s of SWATCHES)
    assert.ok(
      ratio(fabricColors[s].cloth, fabricColors[s].letter) >= 4.5,
      `${s} ${ratio(fabricColors[s].cloth, fabricColors[s].letter).toFixed(2)}`,
    );
});
