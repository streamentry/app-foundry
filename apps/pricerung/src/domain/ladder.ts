const MIN_GAP = 10;
const SPAN = 110;
/** A top price this far above the lowest fills the span. Anything closer is drawn on the same scale in every ladder. */
const FULL = 0.25;

/** Share of the span between the lowest price and one `delta` above it. */
const drop = (delta: number, widest: number, lowest: number): number => {
  const full = Math.max(widest, lowest * FULL);
  return full > 0 ? Math.max(0, delta) / full : 0;
};

/**
 * Space above a rung, in proportion to its step up from the previous one. The scale is the same for every item, so a
 * near tie looks like one; only a ladder that would not fit is squeezed into the span.
 */
export const rungGap = (step: number, widest: number, lowest: number): number => MIN_GAP + drop(step, widest, lowest) * SPAN;

/** Rung positions in the small ladder of `height`, cheapest first, at least `apart` from each other while they fit. */
export const rungTops = (deltas: readonly number[], lowest: number, height: number, apart: number): readonly number[] =>
  deltas.map((d, i) => Math.min(height, Math.max(i * apart, drop(d, deltas.at(-1)!, lowest) * height)));
