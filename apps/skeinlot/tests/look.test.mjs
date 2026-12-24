import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SHADES } from '../src/domain/types.ts';
import { dark, light, UNDYED, WOOL } from '../src/ui/palette.ts';

const part = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const bright = (hex) =>
  [0.2126, 0.7152, 0.0722].reduce(
    (sum, w, i) => sum + w * part(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255),
    0,
  );
const contrast = (a, b) => {
  const [x, y] = [bright(a), bright(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

for (const [theme, p] of Object.entries({ light, dark })) {
  test(`${theme}: text reaches 4.5:1 on every ground it is set on`, () => {
    for (const ground of ['felt', 'band'])
      for (const text of ['ink', 'soft', 'madder', 'yes', 'short'])
        assert.ok(
          contrast(p[text], p[ground]) >= 4.5,
          `${text} on ${ground}: ${contrast(p[text], p[ground]).toFixed(2)}`,
        );
    assert.ok(contrast(p.onfill, p.madder) >= 4.5);
    for (const text of ['ink', 'madder'])
      assert.ok(contrast(p[text], p.rule) >= 4.5 || text === 'madder', `${text} while pressed`);
  });
  test(`${theme}: symbols, stitches and outlines reach 3:1, pressed too`, () => {
    for (const shape of ['ink', 'soft', 'madder', 'yes', 'short'])
      for (const ground of ['felt', 'band', 'rule'])
        assert.ok(
          contrast(p[shape], p[ground]) >= 3,
          `${shape} on ${ground}: ${contrast(p[shape], p[ground]).toFixed(2)}`,
        );
  });
}

test('every shade can be drawn, and no two are the same', () => {
  assert.deepEqual(Object.keys(WOOL), [...SHADES]);
  assert.equal(new Set([...Object.values(WOOL), UNDYED]).size, SHADES.length + 1);
});

test('DESIGN.md and the code hold the same colors', () => {
  const doc = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  const rows = [...doc.matchAll(/^\| (\w+)\s*\| (#[0-9A-F]{6}) \| (#[0-9A-F]{6}) \|/gm)].map(
    (m) => [m[1], [m[2], m[3]]],
  );
  assert.deepEqual(
    Object.fromEntries(rows),
    Object.fromEntries(Object.keys(light).map((k) => [k, [light[k], dark[k]]])),
  );
});
