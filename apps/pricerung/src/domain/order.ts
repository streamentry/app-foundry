import { rank } from './compare.ts';
import { describePack } from './pack.ts';
import type { Book, Item, Quote } from './types.ts';

export interface OrderLine { readonly item: Item; readonly quote: Quote; readonly cases: number; readonly total: number }
export interface OrderGroup { readonly supplier: string; readonly lines: readonly OrderLine[]; readonly total: number }
export interface SingleSupplier { readonly supplier: string; readonly total: number; readonly missing: number }
export interface Order {
  readonly groups: readonly OrderGroup[];
  readonly total: number;
  /** Buying every priced item from one supplier: complete suppliers first, then cheapest. */
  readonly single: readonly SingleSupplier[];
  readonly unpriced: readonly string[];
}

const sum = (xs: readonly { readonly total: number }[]): number => xs.reduce((a, x) => a + x.total, 0);

/** The cheapest whole-case order for every item that has a need. */
export function buildOrder(items: Book['items']): Order {
  const needed = items.filter((i) => i.need !== null);
  const priced = needed.filter((i) => i.quotes.length > 0);
  const lines = priced.map((item): OrderLine => {
    const top = rank(item, 'need')[0]!;
    return { item, quote: top.quote, cases: top.cases!, total: top.value };
  });
  const suppliers = [...new Set(priced.flatMap((i) => i.quotes.map((q) => q.supplier)))];
  const groups = suppliers
    .map((supplier) => ({ supplier, lines: lines.filter((l) => l.quote.supplier === supplier) }))
    .filter((g) => g.lines.length > 0)
    .map((g) => ({ ...g, total: sum(g.lines) }))
    .sort((a, b) => a.supplier.localeCompare(b.supplier));
  const single = suppliers
    .map((supplier): SingleSupplier => {
      const own = priced.map((i) => rank(i, 'need').find((r) => r.quote.supplier === supplier));
      return { supplier, total: own.reduce((a, r) => a + (r?.value ?? 0), 0), missing: own.filter((r) => !r).length };
    })
    .sort((a, b) => a.missing - b.missing || a.total - b.total || a.supplier.localeCompare(b.supplier));
  const total = sum(lines);
  return { groups, total, single, unpriced: needed.filter((i) => i.quotes.length === 0).map((i) => i.name) };
}

/**
 * The cheapest supplier with every item, to compare the order with. An order that all goes to one supplier is compared
 * with the next one: "Mill alone costs the same" says nothing when the order is Mill alone. Null when there is no rival.
 */
export function rivalOf(order: Order): { readonly supplier: string; readonly saving: number } | null {
  const only = order.groups.length === 1 ? order.groups[0]!.supplier : null;
  const rival = order.single.find((s) => s.missing === 0 && s.supplier !== only);
  return rival ? { supplier: rival.supplier, saving: rival.total - order.total } : null;
}

/** Plain text for one supplier or the whole order, ready to paste into a message. */
export function orderText(order: Order, money: (minor: number) => string, supplier?: string): string {
  const groups = supplier === undefined ? order.groups : order.groups.filter((g) => g.supplier === supplier);
  const blocks = groups.map((g) => [
    g.supplier,
    ...g.lines.map((l) => `${l.cases} ${l.cases === 1 ? 'case' : 'cases'} ${l.item.name}, ${describePack(l.quote.pack)}`),
    `Expected total ${money(g.total)}`,
  ].join('\n'));
  if (supplier === undefined && order.unpriced.length > 0) blocks.push(`No price yet: ${order.unpriced.join(', ')}`);
  return blocks.join('\n\n');
}
