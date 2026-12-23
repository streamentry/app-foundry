import { EMPTY_BOOK } from './book.ts';
import { parseItem } from './backup.ts';
import type { Book, Item } from './types.ts';

/** The part of a synchronous key-value store the vault needs. Each call is atomic on its own. */
export interface KV {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): readonly string[];
}

export interface Loaded {
  readonly book: Book;
  /** Currency the saved prices are in; null when nothing was saved yet. */
  readonly currency: string | null;
  /** Items whose data could not be read. It stays on disk. */
  readonly lost: number;
  /** The index could not be read. Nothing is written until `setAside`. */
  readonly blocked: boolean;
}

interface Entry { readonly id: string; readonly key: string }
interface Index { readonly rev: number; readonly currency: string; readonly entries: readonly Entry[] }

const INDEX = 'pricerung.index.v1';
const ASIDE = `${INDEX}.unreadable`;
const ITEM = 'pricerung.item.v1.';
const itemKey = (id: string, rev: number): string => `${ITEM}${id}.${rev}`;
const isText = (v: unknown): v is string => typeof v === 'string' && v !== '';

function parseIndex(raw: string): Index {
  const v = JSON.parse(raw) as { rev?: unknown; currency?: unknown; entries?: unknown } | null;
  if (typeof v !== 'object' || v === null || !Number.isSafeInteger(v.rev) || !isText(v.currency) || !Array.isArray(v.entries)) throw new Error('index');
  const entries = v.entries.map((e: unknown): Entry => {
    const { id, key } = (e ?? {}) as { id?: unknown; key?: unknown };
    if (!isText(id) || !isText(key)) throw new Error('index');
    return { id, key };
  });
  return { rev: v.rev as number, currency: v.currency, entries };
}

/**
 * Copy-on-write storage. Changed items go to new keys, then one write of the index makes them current, then the old
 * keys are removed. Stopping at any point leaves the complete old book or the complete new one.
 */
export function createVault(kv: KV) {
  let index: Index = { rev: 0, currency: '', entries: [] };
  let saved = new Map<string, Item>();
  let lost: readonly Entry[] = [];
  let blocked = false;

  /** Best effort: a key left behind only wastes space and is swept at the next launch. */
  const discard = (keys: readonly string[]): void => { for (const k of keys) { try { kv.remove(k); } catch { return; } } };
  /** Removes item data no index points to, unless a set-aside index may still refer to it. */
  const sweep = (): void => {
    try {
      const keys = kv.keys();
      if (keys.some((k) => k.startsWith(ASIDE))) return;
      const used = new Set(index.entries.map((e) => e.key));
      discard(keys.filter((k) => k.startsWith(ITEM) && !used.has(k)));
    } catch { /* nothing depends on it */ }
  };

  return {
    load(): Loaded {
      try {
        const raw = kv.get(INDEX);
        if (raw === null) return { book: EMPTY_BOOK, currency: null, lost: 0, blocked: false };
        index = parseIndex(raw);
      } catch {
        blocked = true;
        return { book: EMPTY_BOOK, currency: null, lost: 0, blocked: true };
      }
      const items: Item[] = [];
      const missing: Entry[] = [];
      for (const e of index.entries) {
        try { items.push(parseItem(JSON.parse(kv.get(e.key) ?? 'null'))); } catch { missing.push(e); }
      }
      saved = new Map(items.map((i) => [i.id, i]));
      lost = missing;
      sweep();
      return { book: { items }, currency: index.currency, lost: lost.length, blocked: false };
    },

    /** False when nothing changed on disk; the caller must not show the new book as saved. */
    save(book: Book, currency: string): boolean {
      if (blocked) return false;
      const rev = index.rev + 1;
      const keys = new Map(index.entries.map((e) => [e.id, e.key]));
      const inBook = new Set(book.items.map((i) => i.id));
      const keptLost = lost.filter((e) => !inBook.has(e.id));
      const written: string[] = [];
      let next: Index;
      try {
        const entries = book.items.map((item): Entry => {
          const current = keys.get(item.id);
          if (current !== undefined && saved.get(item.id) === item) return { id: item.id, key: current };
          const key = itemKey(item.id, rev);
          written.push(key);
          kv.set(key, JSON.stringify(item));
          return { id: item.id, key };
        });
        next = { rev, currency, entries: [...entries, ...keptLost] };
        kv.set(INDEX, JSON.stringify(next));
      } catch {
        discard(written);
        return false;
      }
      const current = new Set(next.entries.map((e) => e.key));
      const untouchable = new Set(lost.map((e) => e.key));
      const old = index.entries.filter((e) => !current.has(e.key) && !untouchable.has(e.key));
      index = next;
      saved = new Map(book.items.map((i) => [i.id, i]));
      lost = keptLost;
      discard(old.map((e) => e.key));
      return true;
    },

    /** Deletes the whole book, including data that could not be read or was set aside. */
    erase(currency: string): boolean {
      if (blocked) return false;
      const next: Index = { rev: index.rev + 1, currency, entries: [] };
      try { kv.set(INDEX, JSON.stringify(next)); } catch { return false; }
      index = next;
      saved = new Map();
      lost = [];
      try { discard(kv.keys().filter((k) => k.startsWith(ITEM) || k.startsWith(ASIDE))); } catch { /* swept later */ }
      return true;
    },

    /** How many unreadable items remain set aside. */
    lostCount: (): number => lost.length,

    /** Keeps a copy of the unreadable index, then allows a fresh start. Item data stays on disk. */
    setAside(): boolean {
      try {
        const raw = kv.get(INDEX);
        const name = kv.get(ASIDE) === null ? ASIDE : `${ASIDE}.${Date.now()}.${kv.keys().length}`;
        if (raw !== null) kv.set(name, raw);
        // Start above any earlier revision so new keys cannot collide with the data left behind.
        index = { rev: Date.now(), currency: '', entries: [] };
        saved = new Map();
        lost = [];
        blocked = false;
        return true;
      } catch {
        return false;
      }
    },
  };
}
