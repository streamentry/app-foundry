import { MEASURES, ceilTo, type System } from './measure.ts';

/**
 * Cut sizes. With a seam `s` on every side, a half-square triangle needs s(2 + √2) more than its finished size and the
 * big square for four flying geese needs s(2 + 2√2) more. For a 1/4 in seam, rounded up to the next eighth, those are
 * the published 7/8 in and 1 1/4 in. Metric plans use the same geometry with their own seam, rounded up to a
 * millimetre. `pair` is both seams together (2s).
 */

/** The smallest whole x with a·x² ≥ b. Compares whole numbers, so rounding in the square root cannot matter. */
function rootUp(a: number, b: number): number {
  let x = Math.floor(Math.sqrt(b / a));
  while (a * x * x < b) x += 1;
  while (x > 0 && a * (x - 1) * (x - 1) >= b) x -= 1;
  return x;
}

export const squareCut = (finished: number, pair: number): number => finished + pair;

/** Two half-square triangles from two squares of this size. */
export function triangleCut(
  finished: number,
  pair: number,
  system: System,
  oversize: boolean,
): number {
  const { cutStep, oversize: extra } = MEASURES[system];
  return finished + ceilTo(pair + rootUp(2, pair * pair), cutStep) + (oversize ? extra : 0);
}

/** Four flying geese from one large square and four small ones. */
export function geeseCuts(
  width: number,
  height: number,
  pair: number,
  system: System,
  oversize: boolean,
): { readonly large: number; readonly small: number } {
  const { cutStep, oversize: extra } = MEASURES[system];
  return {
    large: width + ceilTo(pair + rootUp(1, 2 * pair * pair), cutStep) + (oversize ? 2 * extra : 0),
    small: triangleCut(height, pair, system, oversize),
  };
}
