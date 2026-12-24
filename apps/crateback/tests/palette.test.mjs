import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dark, light } from '../src/ui/palette.ts';

const channel = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Every text colour on every surface it is set on. */
const TEXT = [
  ...['ink', 'faint', 'out', 'back', 'wait'].flatMap((c) => [
    [c, 'paper'],
    [c, 'stub'],
  ]),
  ['paper', 'action'],
  ['ink', 'rule'],
];
/** Arrows, bars, chip edges and control edges. */
const SHAPES = ['ink', 'faint', 'out', 'back', 'wait', 'action'].flatMap((c) => [
  [c, 'paper'],
  [c, 'stub'],
]);
/** While a control is pressed its symbols sit on the rule colour. */
const PRESSED = ['faint', 'out', 'back', 'wait'].map((c) => [c, 'rule']);

for (const [name, p] of Object.entries({ light, dark })) {
  test(`${name}: text pairs reach 4.5:1`, () => {
    for (const [fg, bg] of TEXT) {
      const r = ratio(p[fg], p[bg]);
      assert.ok(r >= 4.5, `${fg} on ${bg}: ${r.toFixed(2)}`);
    }
  });
  test(`${name}: symbols, bars and control edges reach 3:1, pressed ones too`, () => {
    for (const [fg, bg] of [...SHAPES, ...PRESSED]) {
      const r = ratio(p[fg], p[bg]);
      assert.ok(r >= 3, `${fg} on ${bg}: ${r.toFixed(2)}`);
    }
  });
}

test('the code and DESIGN.md hold the same colours', () => {
  const doc = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  const rows = [...doc.matchAll(/^\| (\w+)\s*\| (#[0-9A-F]{6})\s*\| (#[0-9A-F]{6})\s*\|/gm)];
  const listed = Object.fromEntries(rows.map(([, token, l, d]) => [token, [l, d]]));
  assert.deepEqual(
    listed,
    Object.fromEntries(Object.keys(light).map((k) => [k, [light[k], dark[k]]])),
  );
});
