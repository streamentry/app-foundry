import { addDays, monthOf, type Day } from './dates.ts';
import type { Action, Batch, Product, Shop } from './types.ts';

export interface ProductLoss {
  readonly product: Product;
  /** Units written off. */
  readonly pulledUnits: number;
  /** Their shelf value, for the units that had a price. */
  readonly pulledValue: number;
  /** Batches that ended with units pulled. */
  readonly pulledBatches: number;
  /** Batches closed, pulled or sold out. */
  readonly closedBatches: number;
  /** Units those closed batches started with. */
  readonly stockedUnits: number;
}

export interface MonthLosses {
  readonly month: string;
  readonly pulledUnits: number;
  readonly pulledValue: number;
  /** Pulled units with no price, which the value above leaves out. */
  readonly unpricedUnits: number;
  readonly markdowns: number;
  /** The most the markdowns took off: units counted at each markdown times the cut. Fewer may have sold. */
  readonly markdownValue: number;
  readonly soldOut: number;
  readonly closed: number;
  /** Units the closed batches started with. */
  readonly stockedUnits: number;
  /** Products with something pulled, costliest first. */
  readonly byProduct: readonly ProductLoss[];
}

export interface Closed {
  readonly batch: Batch;
  readonly product: Product;
  readonly end: Action;
}

function closedBatches(shop: Shop): readonly Closed[] {
  const products = new Map(shop.products.map((p) => [p.id, p]));
  const batches = new Map(shop.batches.map((b) => [b.id, b]));
  const out: Closed[] = [];
  for (const a of shop.actions) {
    if (a.kind !== 'sold' && a.kind !== 'pull') continue;
    const batch = batches.get(a.batchId);
    const product = batch && products.get(batch.productId);
    if (batch && product) out.push({ batch, product, end: a });
  }
  return out;
}

function tally(closed: readonly Closed[]): readonly ProductLoss[] {
  const rows = new Map<string, ProductLoss>();
  for (const { batch, product, end } of closed) {
    const row = rows.get(product.id) ?? {
      product,
      pulledUnits: 0,
      pulledValue: 0,
      pulledBatches: 0,
      closedBatches: 0,
      stockedUnits: 0,
    };
    const pulled = end.kind === 'pull' ? end.left : 0;
    rows.set(product.id, {
      product,
      pulledUnits: row.pulledUnits + pulled,
      pulledValue: row.pulledValue + pulled * (batch.priceMinor ?? 0),
      pulledBatches: row.pulledBatches + (pulled > 0 ? 1 : 0),
      closedBatches: row.closedBatches + 1,
      stockedUnits: row.stockedUnits + batch.qty,
    });
  }
  return [...rows.values()].sort(
    (a, b) =>
      b.pulledValue - a.pulledValue ||
      b.pulledUnits - a.pulledUnits ||
      a.product.name.localeCompare(b.product.name),
  );
}

/** The batches closed in a month, latest first, so a wrong pull or sold-out can be found and undone. */
export const closedIn = (shop: Shop, month: string): readonly Closed[] =>
  closedBatches(shop)
    .filter((c) => monthOf(c.end.day) === month)
    .sort((a, b) => b.end.at - a.end.at);

/** What dates cost in one month, counted on the day each entry was made. */
export function monthLosses(shop: Shop, month: string): MonthLosses {
  const closed = closedBatches(shop).filter((c) => monthOf(c.end.day) === month);
  const rows = tally(closed);
  const batches = new Map(shop.batches.map((b) => [b.id, b]));
  let markdowns = 0;
  let markdownValue = 0;
  let unpricedUnits = 0;
  // The cut already in force on each batch, so a deeper markdown counts only its extra part.
  const inForce = new Map<string, number>();
  for (const a of shop.actions) {
    if (a.kind !== 'markdown') continue;
    const before = inForce.get(a.batchId) ?? 0;
    inForce.set(a.batchId, a.pct);
    if (monthOf(a.day) !== month) continue;
    markdowns += 1;
    const price = batches.get(a.batchId)?.priceMinor ?? 0;
    markdownValue += Math.round((a.left * price * (a.pct - before)) / 100);
  }
  for (const c of closed)
    if (c.end.kind === 'pull' && c.batch.priceMinor === null) unpricedUnits += c.end.left;
  return {
    month,
    pulledUnits: rows.reduce((n, r) => n + r.pulledUnits, 0),
    pulledValue: rows.reduce((n, r) => n + r.pulledValue, 0),
    unpricedUnits,
    markdowns,
    markdownValue,
    soldOut: closed.filter((c) => c.end.kind === 'sold').length,
    closed: closed.length,
    stockedUnits: rows.reduce((n, r) => n + r.stockedUnits, 0),
    byProduct: rows.filter((r) => r.pulledUnits > 0),
  };
}

/** Months with any entry, newest first, always including `current`. */
export function monthsWithEntries(shop: Shop, current: string): readonly string[] {
  const months = new Set<string>([current]);
  for (const a of shop.actions) months.add(monthOf(a.day));
  return [...months].sort().reverse();
}

export const ORDER_LESS_DAYS = 60;
const ORDER_LESS_BATCHES = 2;
const ORDER_LESS_SHARE = 0.25;

export interface OrderLess extends ProductLoss {
  /** Whole per cent of the stocked units that were pulled. */
  readonly share: number;
}

/**
 * Products that keep running out of date: in the last sixty days at least two batches ended with units pulled,
 * and a quarter or more of what was stocked was written off.
 */
export function orderLess(shop: Shop, today: Day): readonly OrderLess[] {
  const since = addDays(today, -ORDER_LESS_DAYS);
  const recent = closedBatches(shop).filter((c) => c.end.day > since && c.end.day <= today);
  return tally(recent)
    .filter((r) => !r.product.retired && r.pulledBatches >= ORDER_LESS_BATCHES)
    .filter((r) => r.pulledUnits / r.stockedUnits >= ORDER_LESS_SHARE)
    .map((r) => ({ ...r, share: Math.round((r.pulledUnits / r.stockedUnits) * 100) }));
}
