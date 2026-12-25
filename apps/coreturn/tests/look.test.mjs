import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DAY_PAINT, NIGHT_PAINT } from '../src/ui/paint.ts';
import { stripeCount } from '../src/ui/stripes.ts';

const channel = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const TEXT = [
  ['ink', 'floor'],
  ['ink', 'tag'],
  ['dim', 'floor'],
  ['dim', 'tag'],
  ['late', 'tag'],
  ['late', 'floor'],
  ['soon', 'tag'],
  ['soon', 'floor'],
  ['good', 'tag'],
  ['good', 'floor'],
  ['onslab', 'slab'],
  ['slabdim', 'slab'],
  ['hazard', 'slab'],
  ['onfill', 'hazard'],
];
const SHAPES = [
  ['dim', 'tag'],
  ['dim', 'floor'],
  ['ink', 'hazard'],
];

for (const [name, paint] of [
  ['day', DAY_PAINT],
  ['night', NIGHT_PAINT],
]) {
  test(`${name}: every text pair reaches 4.5 to 1`, () => {
    for (const [a, b] of TEXT)
      assert.ok(
        ratio(paint[a], paint[b]) >= 4.5,
        `${a} on ${b}: ${ratio(paint[a], paint[b]).toFixed(2)}`,
      );
  });
}
test('edges that carry meaning reach 3 to 1', () => {
  for (const [a, b] of SHAPES) assert.ok(ratio(DAY_PAINT[a], DAY_PAINT[b]) >= 3, `${a} ${b}`);
  assert.ok(ratio(NIGHT_PAINT.hazard, NIGHT_PAINT.floor) >= 3);
  assert.ok(ratio(NIGHT_PAINT.dim, NIGHT_PAINT.tag) >= 3);
});
test('the table in DESIGN.md is the paint in the code', () => {
  const md = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  for (const token of Object.keys(DAY_PAINT)) {
    const row = md.match(new RegExp(`\\| ${token}\\s+\\| (#\\w{6})\\s+\\| (#\\w{6})`));
    assert.deepEqual([row?.[1], row?.[2]], [DAY_PAINT[token], NIGHT_PAINT[token]], token);
  }
});
test('the hazard bar has enough stripes for its width and none without risk', () => {
  assert.equal(stripeCount(0), 0);
  assert.ok(stripeCount(320) * 16 >= 320);
});

test('DESIGN.md shows the nudge lines that the app sends', async () => {
  const { LINES } = await import('../src/logic/nudge-lines.ts');
  const md = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  for (const { title, body } of Object.values(LINES).flat())
    assert.ok(md.includes(`"${title}" / "${body}"`), title);
});
