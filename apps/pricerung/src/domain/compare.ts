import { convert, type UnitId } from './units.ts';
import { packTotal } from './pack.ts';
import type { Item, PastPrice, Quote, Serving } from './types.ts';

/** `unit`: cheapest per usable unit. `need`: cheapest way to cover the amount needed, in whole cases. */
export type Basis = 'unit' | 'need';

export interface Rung {
  readonly quote: Quote;
  /** Minor units per basis unit, or for the whole need. */
  readonly value: number;
  /** How much more than the cheapest rung. */
  readonly delta: number;
  readonly best: boolean;
  /** Whole cases to buy; null when no need is set. */
  readonly cases: number | null;
}

type Priced = Pick<PastPrice, 'priceMinor' | 'pack' | 'yieldPct'>;
/** Relative tolerance: far below a cent on any real case, far above floating-point noise. */
const EPS = 1e-9;

export const usable = (q: Priced, basis: UnitId): number => (packTotal(q.pack, basis) * q.yieldPct) / 100;

export const unitCost = (q: Priced, basis: UnitId): number => q.priceMinor / usable(q, basis);

export const casesFor = (q: Priced, need: number, basis: UnitId): number =>
  Math.max(1, Math.ceil((need / usable(q, basis)) * (1 - EPS)));

export const servingCost = (q: Priced, serving: Serving): number => unitCost(q, serving.unit) * serving.size;

export function rank(item: Item, by: Basis): readonly Rung[] {
  const need = item.need;
  const rows = item.quotes.map((quote) => {
    const cases = need === null ? null : casesFor(quote, need, item.basis);
    const value = by === 'need' && cases !== null ? cases * quote.priceMinor : unitCost(quote, item.basis);
    return { quote, cases, value };
  });
  const sorted = [...rows].sort((a, b) => {
    const gap = a.value - b.value;
    return Math.abs(gap) > EPS * Math.max(a.value, b.value) ? gap : a.quote.supplier.localeCompare(b.quote.supplier);
  });
  const low = sorted[0]?.value ?? 0;
  return sorted.map((r) => {
    const best = r.value - low <= EPS * low;
    return { ...r, best, delta: best ? 0 : r.value - low };
  });
}

/** Different suppliers with a price: two packs from one supplier are not a comparison. */
export const supplierCount = (item: Item): number => new Set(item.quotes.map((q) => q.supplier)).size;

export const bestBy = (item: Item, by: Basis): Rung | null => rank(item, by)[0] ?? null;

/** True when the cheapest per unit is not the cheapest way to buy the amount needed. */
export function answerFlips(item: Item): boolean {
  if (item.need === null) return false;
  const unit = bestBy(item, 'unit');
  const forNeed = rank(item, 'need').find((r) => r.quote.id === unit?.quote.id);
  return forNeed !== undefined && !forNeed.best;
}

/** Change in cost per unit since the previous price (0.1 = up 10%), so a smaller case at the same price shows too. */
export function priceChange(quote: Quote): number | null {
  const before = quote.history[0];
  if (!before) return null;
  const unit = quote.pack.unit;
  return unitCost(quote, unit) / unitCost(before, unit) - 1;
}

/** The unit's amount in another unit, for display. */
export const needIn = (need: number, from: UnitId, to: UnitId): number => convert(need, from, to);
