import { HISTORY_LIMIT, MAX_ITEMS, MAX_NAME, MAX_QUOTES, unifySuppliers } from './book.ts';
import { MAX_PRICE_MINOR } from './money.ts';
import { UNITS, isUnit, type Dim } from './units.ts';
import type { Book, Item, Pack, PastPrice, Quote, Serving } from './types.ts';

const APP = 'pricerung';
const VERSION = 1;
/** Above the size of a completely full book, so a backup the app saves is one it can restore. */
export const MAX_BACKUP_BYTES = 160 * 1024 * 1024;
/** Above any price or converted amount the forms accept. */
const MAX_VALUE = MAX_PRICE_MINOR;
type Raw = Record<string, unknown>;

function need(ok: boolean, what: string): asserts ok {
  if (!ok) throw new RangeError(`This file is not a usable Pricerung backup (${what}).`);
}
function record(v: unknown, what: string): Raw {
  need(typeof v === 'object' && v !== null && !Array.isArray(v), what);
  return v as Raw;
}
const text = (v: unknown, what: string): string => { need(typeof v === 'string' && v.trim() !== '' && v.length <= MAX_NAME, what); return v; };
const positive = (v: unknown, what: string): number => { need(typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= MAX_VALUE, what); return v; };
const time = (v: unknown): number => { need(typeof v === 'number' && Number.isFinite(v) && v >= 0, 'date'); return v; };
const list = (v: unknown, max: number, what: string): unknown[] => { need(Array.isArray(v) && v.length <= max, what); return v; };

function pack(v: unknown, dim: Dim): Pack {
  const p = record(v, 'pack');
  need(isUnit(p.unit) && UNITS[p.unit].dim === dim, 'pack unit');
  const count = positive(p.count, 'pack count');
  need(Number.isInteger(count), 'pack count');
  return { count, size: positive(p.size, 'pack size'), unit: p.unit };
}
function past(v: unknown, dim: Dim): PastPrice {
  const q = record(v, 'price');
  const priceMinor = positive(q.priceMinor, 'price');
  const yieldPct = positive(q.yieldPct, 'yield');
  need(Number.isInteger(priceMinor), 'price');
  need(yieldPct >= 1 && yieldPct <= 100, 'yield');
  return { priceMinor, pack: pack(q.pack, dim), yieldPct, at: time(q.at) };
}
function quote(v: unknown, dim: Dim): Quote {
  const q = record(v, 'price');
  return { ...past(q, dim), id: text(q.id, 'id'), supplier: text(q.supplier, 'supplier'), history: list(q.history, HISTORY_LIMIT, 'history').map((h) => past(h, dim)) };
}
function serving(v: unknown, dim: Dim): Serving | null {
  if (v === null) return null;
  const s = record(v, 'serving');
  need(isUnit(s.unit) && UNITS[s.unit].dim === dim, 'serving');
  return { size: positive(s.size, 'serving'), unit: s.unit };
}
const unique = (ids: readonly { readonly id: string }[]): void => need(new Set(ids.map((x) => x.id)).size === ids.length, 'repeated id');

/** Validates one stored or imported item completely. */
export function parseItem(v: unknown): Item {
  const i = record(v, 'item');
  const dim = i.dim;
  need(dim === 'weight' || dim === 'volume' || dim === 'count', 'measure');
  need(isUnit(i.basis) && UNITS[i.basis].dim === dim, 'unit');
  const quotes = list(i.quotes, MAX_QUOTES, 'prices').map((q) => quote(q, dim));
  unique(quotes);
  return {
    name: text(i.name, 'name'), dim, basis: i.basis, need: i.need === null ? null : positive(i.need, 'need'), serving: serving(i.serving, dim),
    id: text(i.id, 'id'), quotes, createdAt: time(i.createdAt),
  };
}

export function makeBackup(book: Book, now: Date): { app: string; version: number; exportedAt: string; book: Book } {
  return { app: APP, version: VERSION, exportedAt: now.toISOString(), book };
}

/** The backup file. Compact: indenting it nearly triples a large book. */
export const backupText = (book: Book, currency: string, now: Date): string => JSON.stringify({ ...makeBackup(book, now), currency });

/** Checks the whole file before anything is replaced; throws RangeError with a readable reason. */
export function parseBackup(raw: string): Book {
  let json: unknown;
  try { json = JSON.parse(raw); } catch { throw new RangeError('This file is not a Pricerung backup.'); }
  const file = record(json, 'contents');
  need(file.app === APP, 'made by another app');
  need(file.version === VERSION, 'made by a different version');
  const items = list(record(file.book, 'contents').items, MAX_ITEMS, 'items').map(parseItem);
  unique(items);
  return unifySuppliers({ items });
}
