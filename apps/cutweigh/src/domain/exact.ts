import type { Unit } from './types.ts';

/**
 * The only place where anything is rounded. Every sum in the app is a fraction of two whole numbers until its last step,
 * and that step is `divide`. BigInt, because cost times weight soon passes what a float can hold.
 */
export function divide(n: bigint, d: bigint): number {
  if (d <= 0n) throw new RangeError('divide: the denominator must be above zero');
  // Half up is the floor of n/d + 1/2. BigInt division cuts towards zero, so go one down below zero.
  const top = 2n * n + d;
  const bottom = 2n * d;
  const cut = top / bottom;
  return Number(top % bottom < 0n ? cut - 1n : cut);
}

/** Steps in one unit: a weight is a whole number of grams, or of hundredths of a pound. */
export const STEPS: Readonly<Record<Unit, bigint>> = { kg: 1000n, lb: 100n };

/**
 * What one step weighs, in ten-millionths of a gram, which is exact for both: a pound is 453.59237 g by definition. Only
 * for comparing a test in pounds with one in kilograms.
 */
export const MASS: Readonly<Record<Unit, bigint>> = { kg: 10_000_000n, lb: 45_359_237n };

/** Splits a whole number by weights. The parts add back up exactly: the largest remainders get what rounding left. */
export function shareOut(total: number, weights: readonly bigint[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0n);
  if (sum <= 0n) throw new RangeError('shareOut: nothing to share by');
  const parts = weights.map((w, at) => {
    const top = BigInt(total) * w;
    return { at, whole: Number(top / sum), left: top % sum };
  });
  const missing = total - parts.reduce((s, p) => s + p.whole, 0);
  const lucky = new Set(
    [...parts]
      .sort((a, b) => (a.left === b.left ? a.at - b.at : a.left > b.left ? -1 : 1))
      .slice(0, missing)
      .map((p) => p.at),
  );
  return parts.map((p) => p.whole + (lucky.has(p.at) ? 1 : 0));
}
