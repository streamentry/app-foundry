import { MAX_AMOUNT } from './pack.ts';
import { UNITS } from './units.ts';
import type { Book, Item, ItemInput, PastPrice, Quote, QuoteInput } from './types.ts';

export const EMPTY_BOOK: Book = Object.freeze({ items: Object.freeze([]) });
export const HISTORY_LIMIT = 24;
export const MAX_ITEMS = 1000;
export const MAX_QUOTES = 30;
export const MAX_NAME = 80;

const clean = (s: string): string => s.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME);

function checked(input: ItemInput): ItemInput {
  const name = clean(input.name);
  if (!name) throw new RangeError('Name the item.');
  if (UNITS[input.basis].dim !== input.dim) throw new RangeError('That unit does not fit this item.');
  // Saved data above the limit could not be read back.
  if (input.need !== null && input.need > MAX_AMOUNT) throw new RangeError('The amount needed is too large in this unit.');
  return { name, dim: input.dim, basis: input.basis, need: input.need, serving: input.serving };
}

const mapItem = (book: Book, id: string, f: (i: Item) => Item): Book =>
  ({ items: book.items.map((i) => (i.id === id ? f(i) : i)) });

export function addItem(book: Book, input: ItemInput, id: string, now: number): Book {
  if (book.items.length >= MAX_ITEMS) throw new RangeError(`Pricerung holds up to ${MAX_ITEMS} items.`);
  return { items: [...book.items, { ...checked(input), id, quotes: [], createdAt: now }] };
}

export function updateItem(book: Book, id: string, input: ItemInput): Book {
  return mapItem(book, id, (item) => {
    if (item.quotes.length > 0 && item.dim !== input.dim) throw new RangeError('Remove its prices before changing how it is measured.');
    return { ...item, ...checked(input) };
  });
}

export const setNeed = (book: Book, id: string, need: number | null): Book => mapItem(book, id, (i) => ({ ...i, need }));

export const removeItem = (book: Book, id: string): Book => ({ items: book.items.filter((i) => i.id !== id) });

const samePrice = (a: QuoteInput, b: QuoteInput): boolean =>
  a.priceMinor === b.priceMinor && a.yieldPct === b.yieldPct && a.pack.count === b.pack.count && a.pack.size === b.pack.size && a.pack.unit === b.pack.unit;

/** Adds a price, or replaces one and keeps the old price in its history. Saving the same price only refreshes its date. */
export function saveQuote(book: Book, itemId: string, quoteId: string | null, input: QuoteInput, newId: string, now: number): Book {
  const typed = clean(input.supplier);
  if (!typed) throw new RangeError('Name the supplier.');
  const same = (s: string): boolean => s.toLowerCase() === typed.toLowerCase();
  const all = book.items.flatMap((i) => i.quotes);
  const editing = all.find((q) => q.id === quoteId);
  if (editing && editing.supplier !== typed && same(editing.supplier)) {
    // Correcting the spelling of a supplier corrects it everywhere.
    const items = book.items.map((i) => (i.quotes.some((q) => same(q.supplier)) ? { ...i, quotes: i.quotes.map((q) => (same(q.supplier) ? { ...q, supplier: typed } : q)) } : i));
    return saveQuote({ items }, itemId, quoteId, { ...input, supplier: typed }, newId, now);
  }
  // A new "sysco" joins an existing "Sysco", or one supplier would split into two orders.
  const supplier = all.find((q) => same(q.supplier))?.supplier ?? typed;
  const next: QuoteInput = { supplier, priceMinor: input.priceMinor, pack: input.pack, yieldPct: input.yieldPct };
  return mapItem(book, itemId, (item) => {
    if (UNITS[input.pack.unit].dim !== item.dim) throw new RangeError('That pack does not fit this item.');
    const old = item.quotes.find((q) => q.id === quoteId);
    if (!old) {
      if (item.quotes.length >= MAX_QUOTES) throw new RangeError(`An item holds up to ${MAX_QUOTES} prices.`);
      return { ...item, quotes: [...item.quotes, { ...next, id: newId, at: now, history: [] }] };
    }
    const past: PastPrice = { priceMinor: old.priceMinor, pack: old.pack, yieldPct: old.yieldPct, at: old.at };
    // Another supplier's old price is not this one's history. With the price unchanged, it is a corrected name.
    const history = samePrice(old, next) ? old.history : old.supplier !== supplier ? [] : [past, ...old.history].slice(0, HISTORY_LIMIT);
    const updated: Quote = { ...next, id: old.id, at: now, history };
    return { ...item, quotes: item.quotes.map((q) => (q.id === old.id ? updated : q)) };
  });
}

export const removeQuote = (book: Book, itemId: string, quoteId: string): Book =>
  mapItem(book, itemId, (i) => ({ ...i, quotes: i.quotes.filter((q) => q.id !== quoteId) }));

/** Gives every supplier the first spelling found, for imported books. */
export function unifySuppliers(book: Book): Book {
  const spelling = new Map<string, string>();
  for (const q of book.items.flatMap((i) => i.quotes)) if (!spelling.has(q.supplier.toLowerCase())) spelling.set(q.supplier.toLowerCase(), q.supplier);
  return { items: book.items.map((i) => ({ ...i, quotes: i.quotes.map((q) => ({ ...q, supplier: spelling.get(q.supplier.toLowerCase())! })) })) };
}

/** Supplier names already used, most used first, for one-tap entry. */
export function supplierNames(book: Book): readonly string[] {
  const uses = new Map<string, number>();
  for (const item of book.items) for (const q of item.quotes) uses.set(q.supplier, (uses.get(q.supplier) ?? 0) + 1);
  return [...uses].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
}
