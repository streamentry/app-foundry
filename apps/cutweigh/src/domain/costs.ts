import { divide, GRAMS, shareOut } from './exact.ts';
import { merged, worth } from './figures.ts';
import { said, unsaid, type Line, type Said, type Test, type Why } from './types.ts';

/** `weight`: every kilo of cut costs the same. `value`: a dear cut carries more of the cost than a cheap one. */
export type Method = 'weight' | 'value';
/** Tenths of a percent. */
export const MOST_MARGIN = 950;

export type CutByWeight = {
  readonly line: Line;
  /** Tenths of a percent of the shelf price. Null without a price, or at a price of zero. */
  readonly margin: number | null;
  readonly under: boolean;
};
export type ByWeight = {
  /** Cost less what the by-products fetch. */
  readonly netCost: number;
  /** What a kg or lb of any cut costs; also its break-even price. */
  readonly perUnit: number;
  readonly cuts: readonly CutByWeight[];
};
export type PartByValue = {
  readonly line: Line;
  readonly cost: number;
  readonly breakEven: number;
  readonly under: boolean;
};
export type ByValue = {
  readonly sales: number;
  readonly margin: number;
  readonly parts: readonly PartByValue[];
};
export type Under = { readonly line: Line; readonly breakEven: number };

const cutsOf = (test: Test): Line[] => test.lines.filter((l) => l.kind === 'cut');
const noCuts = (test: Test): Why => (test.lines.length === 0 ? 'nothing-weighed' : 'no-cuts');

function checkMargin(margin: number): bigint {
  if (!Number.isInteger(margin) || margin < 0 || margin > MOST_MARGIN)
    throw new RangeError(`margin out of range: ${margin}`);
  return BigInt(1000 - margin);
}

type Rate = { readonly n: bigint; readonly d: bigint };
/** Net cost of a unit of cut, not rounded yet. */
function rateByWeight(test: Test): Said<Rate> {
  const cuts = cutsOf(test);
  const weight = cuts.reduce((sum, l) => sum + BigInt(l.grams), 0n);
  // In a delivery of a few grams every expected cut can come to zero.
  if (weight === 0n) return unsaid(noCuts(test));
  const { n, d } = GRAMS[test.unit];
  const byproducts = worth(test.lines.filter((l) => l.kind === 'byproduct'));
  const net = BigInt(test.cost) * n - byproducts * d;
  if (net < 0n) return unsaid('byproducts-exceed-cost');
  return said({ n: net, d: d * weight });
}

export function byWeight(ticket: Test): Said<ByWeight> {
  const test = merged(ticket);
  const rate = rateByWeight(test);
  if (!rate.ok) return rate;
  const { n, d } = rate.value;
  const perUnit = divide(n, d);
  const cuts = cutsOf(test).map((line): CutByWeight => {
    const price = BigInt(line.price ?? 0);
    return {
      line,
      margin: price === 0n ? null : divide((price * d - n) * 1000n, price * d),
      // Compared as printed, so that a price equal to the printed break-even is never called too low.
      under: line.price !== null && line.price < perUnit,
    };
  });
  return said({ netCost: divide(n, GRAMS[test.unit].n), perUnit, cuts });
}

/** Everything that is sold, and what it is worth. Refuses while a cut has no price, because the total would lie. */
function shelf(test: Test): Said<{ readonly lines: readonly Line[]; readonly value: bigint }> {
  const cuts = cutsOf(test);
  if (cuts.length === 0) return unsaid(noCuts(test));
  if (cuts.some((l) => l.price === null)) return unsaid('price-missing');
  const lines = test.lines.filter((l) => (l.price ?? 0) > 0);
  const value = worth(lines);
  return value === 0n ? unsaid('no-prices') : said({ lines, value });
}

export function byValue(ticket: Test): Said<ByValue> {
  const test = merged(ticket);
  const sold = shelf(test);
  if (!sold.ok) return sold;
  const { lines, value } = sold.value;
  const { n, d } = GRAMS[test.unit];
  const cost = BigInt(test.cost) * n;
  const costs = shareOut(
    test.cost,
    lines.map((l) => worth([l])),
  );
  const parts = lines.map((line, i): PartByValue => {
    const breakEven = divide(cost * BigInt(line.price ?? 0), value * d);
    return { line, cost: costs[i] ?? 0, breakEven, under: (line.price ?? 0) < breakEven };
  });
  return said({
    sales: divide(value * d, n),
    margin: divide((value * d - cost) * 1000n, value * d),
    parts,
  });
}

/** By weight: the price each cut needs for a margin given in tenths of a percent. */
export function neededPrices(
  ticket: Test,
  margin: number,
): Said<readonly { readonly line: Line; readonly price: number }[]> {
  const keep = checkMargin(margin);
  const test = merged(ticket);
  const rate = rateByWeight(test);
  if (!rate.ok) return rate;
  const price = divide(rate.value.n * 1000n, rate.value.d * keep);
  return said(cutsOf(test).map((line) => ({ line, price })));
}

/** By value: how far all prices have to move together for that margin, in tenths of a percent. */
export function neededMove(ticket: Test, margin: number): Said<number> {
  const keep = checkMargin(margin);
  const test = merged(ticket);
  const sold = shelf(test);
  if (!sold.ok) return sold;
  const { n, d } = GRAMS[test.unit];
  const now = sold.value.value * d * keep;
  return said(divide((BigInt(test.cost) * n * 1000n - now) * 1000n, now));
}

/** Everything that sells for less than it costs, the widest gap first. Empty when nothing can be said. */
export function underBreakEven(test: Test, method: Method): Under[] {
  const found: Under[] = [];
  if (method === 'weight') {
    const w = byWeight(test);
    if (w.ok)
      for (const c of w.value.cuts)
        if (c.under) found.push({ line: c.line, breakEven: w.value.perUnit });
  } else {
    const v = byValue(test);
    if (v.ok)
      for (const { line, breakEven, under } of v.value.parts)
        if (under) found.push({ line, breakEven });
  }
  const gap = ({ line, breakEven }: Under): number => breakEven - (line.price ?? 0);
  return found.sort((a, b) => gap(b) - gap(a));
}
