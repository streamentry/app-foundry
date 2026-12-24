import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { STATION_COLORS } from '../src/yard/face.ts';

register('./support/swap-native.mjs', import.meta.url);
const { DAY, NIGHT, WELL, ON_WELL, DARK_RIM, LIGHT_RIM } = await import('../src/ui/look.ts');

/** Contrast as WCAG 2 defines it. */
function contrast(one, other) {
  const light = [one, other]
    .map((hex) =>
      [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
        const v = Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
        return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      }, 0),
    )
    .sort((a, b) => b - a);
  return (light[0] + 0.05) / (light[1] + 0.05);
}
const atLeast = (least, one, other, what) =>
  assert.ok(contrast(one, other) >= least, `${what}: ${contrast(one, other).toFixed(2)}`);

for (const [name, c] of [
  ['by day', DAY],
  ['by night', NIGHT],
]) {
  test(`${name}, words reach 4.5 to 1 on everything they stand on, also on a pressed row`, () => {
    for (const ink of ['ink', 'soft', 'press', 'alarm', 'fine'])
      for (const ground of ['ground', 'panel'])
        atLeast(4.5, c[ink], c[ground], `${ink} on ${ground}`);
    atLeast(4.5, c.onpress, c.press, 'main button');
    for (const ink of ['ink', 'soft']) atLeast(4.5, c[ink], c.line, `${ink} on a pressed row`);
  });
  test(`${name}, edges and symbols reach 3 to 1`, () => {
    for (const ground of ['ground', 'panel']) atLeast(3, c.rim, c[ground], `rim on ${ground}`);
    for (const ink of ['press', 'alarm', 'fine']) atLeast(3, c[ink], c.line, `${ink} pressed`);
  });
}

test('every number can be read on its flag, and one rim always stands out from the cloth', () => {
  for (const { name, fill, on } of STATION_COLORS) {
    atLeast(4.5, on, fill, name);
    const rims = [contrast(fill, DARK_RIM), contrast(fill, LIGHT_RIM)];
    assert.ok(Math.max(...rims) >= 3, name);
  }
  // A hollow flag has white digits on the dark rim color.
  atLeast(4.5, LIGHT_RIM, DARK_RIM, 'hollow');
  atLeast(4.5, ON_WELL, WELL, 'on the picture ground');
});

test('the table in DESIGN.md is the palette in the code', () => {
  const doc = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  const table = doc.matchAll(/^\| (\w+) +\| (#[0-9A-F]{6}) \| (#[0-9A-F]{6}) \|/gm);
  const listed = [...table].map(([, token, day, night]) => [token, day, night]);
  assert.deepEqual(
    listed,
    Object.keys(DAY).map((token) => [token, DAY[token], NIGHT[token]]),
  );
  assert.ok(doc.includes(WELL));
});
