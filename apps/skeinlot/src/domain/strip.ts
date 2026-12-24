import type { Tenths } from './types.ts';

/** One drawn skein: how much of it is there and how much of that is held, in tenths. */
export type Drawn = { readonly size: Tenths; readonly held: Tenths };

/**
 * A lot as a row of skeins. Held yarn comes first, so its stitch is one run. What does not fit is given as `more`, and
 * the last drawn skein still shows whether held yarn goes on.
 */
export function drawLot(
  onHand: Tenths,
  held: Tenths,
  most: number,
): { readonly skeins: readonly Drawn[]; readonly more: Tenths } {
  const all = Math.ceil(onHand / 10);
  const drawn = Math.min(all, Math.max(0, most));
  const skeins = Array.from({ length: drawn }, (_, i) => {
    const size = Math.min(10, onHand - i * 10);
    return { size, held: Math.min(size, Math.max(0, held - i * 10)) };
  });
  return { skeins, more: Math.max(0, onHand - drawn * 10) };
}

/** Touching the last chosen skein again takes it off; any other touch chooses up to that skein. */
export function pickTo(now: Tenths, index: number, most: Tenths): Tenths {
  const upTo = Math.min(most, (index + 1) * 10);
  return now === upTo ? index * 10 : upTo;
}

export const step = (now: Tenths, by: number, least: Tenths, most: Tenths): Tenths =>
  Math.min(most, Math.max(least, now + by));
