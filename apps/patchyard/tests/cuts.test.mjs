import assert from 'node:assert/strict';
import { test } from 'node:test';
import { geeseCuts, squareCut, triangleCut } from '../src/core/cuts.ts';

// `pair` is both seams together, so 1/4 in is 8 sixteenths and 0.75 cm is 15 mm: always a whole number.
const QUARTER = 8;

test('plain square: finished size plus two seams', () => {
  assert.equal(squareCut(48, QUARTER), 56); // 3 in -> 3 1/2 in
  assert.equal(squareCut(150, 15), 165); // 15 cm -> 16.5 cm
});

test('half-square triangles two at a time: finished + 7/8 in', () => {
  // 7/8 in = 14 sixteenths. 6 in = 96 -> 110 = 6 7/8 in; 3 in = 48 -> 62 = 3 7/8 in.
  assert.equal(triangleCut(96, QUARTER, 'in', false), 110);
  assert.equal(triangleCut(48, QUARTER, 'in', false), 62);
});

test('oversized half-square triangles: finished + 1 in, then trimmed', () => {
  assert.equal(triangleCut(96, QUARTER, 'in', true), 112);
});

test('flying geese four at a time: width + 1 1/4 in and height + 7/8 in', () => {
  // 6 x 3 in geese: large 96 + 20 = 116 = 7 1/4 in, small 48 + 14 = 62 = 3 7/8 in.
  assert.deepEqual(geeseCuts(96, 48, QUARTER, 'in', false), { large: 116, small: 62 });
  // Oversized: + 1 1/2 in and + 1 in.
  assert.deepEqual(geeseCuts(96, 48, QUARTER, 'in', true), { large: 120, small: 64 });
});

test('metric additions come from the metric seam, not from converted inches', () => {
  // Seam 7.5 mm. A triangle needs s(2 + root 2) = 25.6 -> 26 mm. Converted 7/8 in would be 22.2 mm: too small.
  assert.equal(triangleCut(150, 15, 'cm', false), 176);
  // Geese need s(2 + 2 root 2) = 36.2 -> 37 mm. Converted 1 1/4 in would be 31.8 mm: too small.
  assert.deepEqual(geeseCuts(150, 75, 15, 'cm', false), { large: 187, small: 101 });
  // 1 cm seam: 34.1 -> 35 and 48.3 -> 49.
  assert.equal(triangleCut(100, 20, 'cm', false), 135);
  assert.equal(geeseCuts(100, 50, 20, 'cm', false).large, 149);
});

test('the piece is never smaller than the geometry needs, and never a full step larger', () => {
  for (const [system, step] of [
    ['in', 2],
    ['cm', 1],
  ]) {
    for (let pair = 2 * step; pair <= 40; pair += step) {
      const s = pair / 2;
      const add = triangleCut(1000, pair, system, false) - 1000;
      const goose = geeseCuts(1000, 500, pair, system, false).large - 1000;
      assert.ok(
        add >= s * (2 + Math.SQRT2) && add - step < s * (2 + Math.SQRT2),
        `triangle ${system} ${pair}`,
      );
      assert.ok(
        goose >= s * (2 + 2 * Math.SQRT2) && goose - step < s * (2 + 2 * Math.SQRT2),
        `goose ${system} ${pair}`,
      );
      assert.ok(Number.isInteger(add) && Number.isInteger(goose));
    }
  }
});
