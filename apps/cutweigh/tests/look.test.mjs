import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ICONS } from '../../../packages/icons/src/registry.ts';
import { board, paper } from '../src/ui/palette.ts';

/** WCAG 2 contrast. */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

for (const [name, p] of Object.entries({ paper, board })) {
  const holds = (least, pairs) => {
    for (const [front, back] of pairs) {
      const c = contrast(p[front], p[back]);
      assert.ok(c >= least, `${name}: ${front} on ${back} is ${c.toFixed(2)}, not ${least}`);
    }
  };
  test(`${name}: text reaches 4.5:1 wherever it stands`, () => {
    holds(4.5, [
      ...['paper', 'sheet'].flatMap((ground) => ['ink', 'soft', 'oxblood'].map((t) => [t, ground])),
      ['onox', 'oxblood'],
      ['chalk', 'counter'],
      ['chalk', 'key'],
      ['haze', 'counter'],
      ['paper', 'ink'],
    ]);
  });
  test(`${name}: the parts of the bar and the rim of the main button reach 3:1`, () => {
    holds(3, [
      ['cut', 'paper'],
      ['byproduct', 'paper'],
      ['waste', 'paper'],
      ['ink', 'paper'],
      ['chalk', 'counter'],
    ]);
  });
}

test('DESIGN.md and the code hold the same colors', () => {
  const doc = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  const rows = [...doc.matchAll(/^\| (\w+)\s+\| (#[0-9A-F]{6}) \| (#[0-9A-F]{6}) \|/gm)];
  const inDoc = Object.fromEntries(rows.map(([, token, day, night]) => [token, [day, night]]));
  const inCode = Object.fromEntries(Object.keys(paper).map((k) => [k, [paper[k], board[k]]]));
  assert.deepEqual(inDoc, inCode);
});

test('every kind of line has a symbol of its own', () => {
  const { cut, byproduct, void: waste } = ICONS;
  assert.equal(new Set([cut.ios, byproduct.ios, waste.ios]).size, 3);
});
