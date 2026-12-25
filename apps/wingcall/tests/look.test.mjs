import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GEL_TINTS, dark, light } from '../src/ui/palette.ts';
import { GELS } from '../src/domain/house.ts';

const channel = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex) =>
  [1, 3, 5]
    .map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

test('the table in DESIGN.md is what the code uses', () => {
  const doc = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  const rows = [...doc.matchAll(/^\| (\w+)\s+\| (#[0-9A-F]{6}) \| (#[0-9A-F]{6}) \|/gm)];
  assert.equal(rows.length, Object.keys(light).length);
  for (const [, name, l, d] of rows) assert.deepEqual([light[name], dark[name]], [l, d], name);
});

for (const [theme, p] of Object.entries({ light, dark })) {
  test(`${theme}: text 4.5 to 1, shapes 3 to 1`, () => {
    for (const ground of [p.page, p.sheet])
      for (const text of ['ink', 'pencil', 'cue', 'late', 'wait'])
        assert.ok(
          contrast(p[text], ground) >= 4.5,
          `${text} on ${ground}: ${contrast(p[text], ground)}`,
        );
    assert.ok(contrast(p.oncue, p.cue) >= 4.5);
    assert.ok(contrast(p.ink, p.line) >= 4.5, 'text on a pressed ground');
    for (const gel of GEL_TINTS[theme]) assert.ok(contrast(gel, p.sheet) >= 3, `${gel} on a block`);
  });
}
test('a gel for every setup number, no two alike', () => {
  for (const theme of ['light', 'dark']) {
    assert.equal(GEL_TINTS[theme].length, GELS);
    assert.equal(new Set(GEL_TINTS[theme]).size, GELS);
  }
});
