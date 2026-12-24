import { isDay } from './dates.ts';
import type { Currency } from './money.ts';
import { EMPTY_SHOP, addAction, addBatch, saveProduct, saveSection } from './shop.ts';
import type { Action, Batch, Product, Section, Shop } from './types.ts';

export const MAX_BACKUP_BYTES = 20_000_000;
const APP = 'shelfdue';
const VERSION = 1;

/** A backup that cannot be used is a RangeError whose message can be shown as it is. */
const bad = (what: string): never => {
  throw new RangeError(`This file is not a Shelfdue backup that can be read (${what}).`);
};

type Raw = Record<string, unknown>;
const record = (v: unknown, what: string): Raw =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : bad(what);
const text = (v: unknown, what: string): string =>
  typeof v === 'string' && v.length > 0 && v.length <= 200 ? v : bad(what);
const int = (v: unknown, what: string): number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : bad(what);
const flag = (v: unknown, what: string): boolean => (typeof v === 'boolean' ? v : bad(what));
const price = (v: unknown, what: string): number | null => (v === null ? null : int(v, what));
const day = (v: unknown, what: string): string => (isDay(v) ? v : bad(what));
const list = (v: unknown, what: string): unknown[] => (Array.isArray(v) ? v : bad(what));

export function parseSection(v: unknown): Section {
  const r = record(v, 'section');
  return {
    id: text(r.id, 'section id'),
    name: text(r.name, 'section name'),
    order: int(r.order, 'section order'),
    retired: flag(r.retired, 'section'),
    createdAt: int(r.createdAt, 'section'),
  };
}
export function parseProduct(v: unknown): Product {
  const r = record(v, 'product');
  return {
    id: text(r.id, 'product id'),
    name: text(r.name, 'product name'),
    sectionId: text(r.sectionId, 'product section'),
    leadDays: int(r.leadDays, 'markdown days'),
    priceMinor: price(r.priceMinor, 'product price'),
    retired: flag(r.retired, 'product'),
    createdAt: int(r.createdAt, 'product'),
  };
}
export function parseBatch(v: unknown): Batch {
  const r = record(v, 'batch');
  return {
    id: text(r.id, 'batch id'),
    productId: text(r.productId, 'batch product'),
    date: day(r.date, 'batch date'),
    qty: int(r.qty, 'batch units'),
    priceMinor: price(r.priceMinor, 'batch price'),
    addedAt: int(r.addedAt, 'batch'),
    addedDay: day(r.addedDay, 'batch day'),
  };
}
export function parseAction(v: unknown): Action {
  const r = record(v, 'entry');
  const kind = r.kind;
  if (kind !== 'markdown' && kind !== 'keep' && kind !== 'sold' && kind !== 'pull')
    bad('entry kind');
  const step = r.step;
  if (step !== null && step !== 'first' && step !== 'final') bad('entry step');
  return {
    id: text(r.id, 'entry id'),
    batchId: text(r.batchId, 'entry batch'),
    kind: kind as Action['kind'],
    day: day(r.day, 'entry day'),
    at: int(r.at, 'entry time'),
    left: int(r.left, 'entry units'),
    pct: int(r.pct, 'entry per cent'),
    step: step as Action['step'],
  };
}

function unique(items: readonly { readonly id: string }[], what: string): void {
  if (new Set(items.map((i) => i.id)).size !== items.length) bad(`two ${what} share an id`);
}

/**
 * Rebuilds the shop through the same rules as typing it in, so a file can never hold what the app would refuse:
 * a batch without its product, a count that grows, an entry after a close.
 */
export function checkShop(shop: Shop): Shop {
  unique(shop.sections, 'sections');
  unique(shop.products, 'products');
  unique(shop.batches, 'batches');
  unique(shop.actions, 'entries');
  try {
    let setup = EMPTY_SHOP;
    // Retired flags are applied after the links are checked: a retired product may still own batches.
    for (const s of shop.sections) setup = saveSection(setup, { ...s, retired: false });
    for (const p of shop.products) setup = saveProduct(setup, { ...p, retired: false });
    // Each batch is checked on its own with its entries, so a long log is read in one pass.
    const entries = new Map<string, Action[]>();
    for (const a of [...shop.actions].sort((x, y) => x.at - y.at)) {
      const list = entries.get(a.batchId);
      if (list) list.push(a);
      else entries.set(a.batchId, [a]);
    }
    const known = new Set(shop.batches.map((b) => b.id));
    for (const id of entries.keys()) if (!known.has(id)) bad('an entry without its batch');
    const actions: Action[] = [];
    for (const b of shop.batches) {
      let one = addBatch(setup, b);
      for (const a of entries.get(b.id) ?? []) one = addAction(one, a);
      actions.push(...one.actions);
    }
    return {
      sections: setup.sections.map((s, i) => ({ ...s, retired: shop.sections[i]!.retired })),
      products: setup.products.map((p, i) => ({ ...p, retired: shop.products[i]!.retired })),
      batches: [...shop.batches],
      actions: actions.sort((x, y) => x.at - y.at),
    };
  } catch (e) {
    if (e instanceof RangeError && e.message.startsWith('This file')) throw e;
    return bad(e instanceof RangeError ? e.message : 'records do not fit together');
  }
}

export function parseShop(v: unknown): Shop {
  const r = record(v, 'contents');
  return checkShop({
    sections: list(r.sections, 'sections').map(parseSection),
    products: list(r.products, 'products').map(parseProduct),
    batches: list(r.batches, 'batches').map(parseBatch),
    actions: list(r.actions, 'entries').map(parseAction),
  });
}

/** The log, and the price format its amounts were typed in: minor units mean nothing without it. */
export const backupText = (shop: Shop, now: Date, currency?: Currency): string =>
  JSON.stringify({ app: APP, version: VERSION, savedAt: now.toISOString(), currency, shop });

/** The price format saved with a backup, or null for a file without one. The file must already have parsed. */
export function backupCurrency(raw: string): Currency | null {
  try {
    const c = (JSON.parse(raw) as { currency?: { symbol?: unknown; decimals?: unknown } }).currency;
    if (!c || typeof c.symbol !== 'string' || c.symbol.length > 3) return null;
    return c.decimals === 0 || c.decimals === 2 ? { symbol: c.symbol, decimals: c.decimals } : null;
  } catch {
    return null;
  }
}

/** Reads a whole backup or refuses it whole. */
export function parseBackup(raw: string): Shop {
  if (raw.length > MAX_BACKUP_BYTES) bad('too large');
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return bad('not readable');
  }
  const r = record(v, 'contents');
  if (r.app !== APP) bad('made by another app');
  if (r.version !== VERSION) bad('made by a newer version');
  return parseShop(r.shop);
}
