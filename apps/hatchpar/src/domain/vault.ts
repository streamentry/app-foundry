import { parseDay, parseItem, parsePitch } from './backup.ts';
import { EMPTY_TRUCK } from './truck.ts';
import type { Day, Item, Pitch, Truck } from './types.ts';

/** The part of a synchronous key-value store the vault needs. Each call is atomic on its own. */
export interface KV {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): readonly string[];
}

export interface Loaded {
  readonly truck: Truck;
  /** Items, pitches or days whose data could not be read. It stays on disk. */
  readonly lost: number;
  /** The index could not be read. Nothing is written until `setAside`. */
  readonly blocked: boolean;
  /** An unreadable index was set aside earlier and is still on disk. */
  readonly aside: boolean;
}

/** `readable`: the data can be read after all; load again. `failed`: nothing changed for the owner. */
export type SetAside = 'aside' | 'readable' | 'failed';

interface Entry { readonly id: string; readonly key: string }
interface Index { readonly rev: number; readonly entries: readonly Entry[] }

const INDEX = 'hatchpar.index.v1';
const ASIDE = `${INDEX}.unreadable`;
const DATA = 'hatchpar.data.v1.';
const dataKey = (id: string, rev: number): string => `${DATA}${id}.${rev}`;
const isText = (v: unknown): v is string => typeof v === 'string' && v !== '';

function parseIndex(raw: string): Index {
  const v = JSON.parse(raw) as { rev?: unknown; entries?: unknown } | null;
  if (typeof v !== 'object' || v === null || !Number.isSafeInteger(v.rev) || !Array.isArray(v.entries)) throw new Error('index');
  const entries = v.entries.map((e: unknown): Entry => {
    const { id, key } = (e ?? {}) as { id?: unknown; key?: unknown };
    if (!isText(id) || !isText(key)) throw new Error('index');
    return { id, key };
  });
  return { rev: v.rev as number, entries };
}

type Rec = Item | Pitch | Day;
/** Each record under an id that says what it is, in order. */
const flatten = (t: Truck): readonly (readonly [string, Rec])[] => [
  ...t.items.map((r) => [`item:${r.id}`, r] as const), ...t.pitches.map((r) => [`pitch:${r.id}`, r] as const), ...t.days.map((r) => [`day:${r.id}`, r] as const),
];

/**
 * Copy-on-write storage. Changed records go to new keys, then one write of the index makes them current, then the old
 * keys are removed. Stopping at any point leaves the complete old data or the complete new one.
 */
export function createVault(kv: KV) {
  let index: Index = { rev: 0, entries: [] };
  let saved = new Map<string, Rec>();
  let lost: readonly Entry[] = [];
  let blocked = false;

  /** Best effort: a key left behind only wastes space and is swept at the next launch. */
  const discard = (keys: readonly string[]): void => { for (const k of keys) { try { kv.remove(k); } catch { return; } } };
  /** Removes data no index points to, unless a set-aside index may still refer to it. */
  const sweep = (): void => {
    try {
      const keys = kv.keys();
      if (keys.some((k) => k.startsWith(ASIDE))) return;
      const used = new Set(index.entries.map((e) => e.key));
      discard(keys.filter((k) => k.startsWith(DATA) && !used.has(k)));
    } catch { /* nothing depends on it */ }
  };

  const hasAside = (): boolean => { try { return kv.keys().some((k) => k.startsWith(ASIDE)); } catch { return false; } };

  return {
    load(): Loaded {
      blocked = false;
      try {
        const raw = kv.get(INDEX);
        if (raw === null) return { truck: EMPTY_TRUCK, lost: 0, blocked: false, aside: hasAside() };
        index = parseIndex(raw);
      } catch {
        blocked = true;
        return { truck: EMPTY_TRUCK, lost: 0, blocked: true, aside: hasAside() };
      }
      const truck = { items: [] as Item[], pitches: [] as Pitch[], days: [] as Day[] };
      const missing: Entry[] = [];
      for (const e of index.entries) {
        try {
          const v: unknown = JSON.parse(kv.get(e.key) ?? 'null');
          if (e.id.startsWith('item:')) truck.items.push(parseItem(v));
          else if (e.id.startsWith('pitch:')) truck.pitches.push(parsePitch(v));
          else truck.days.push(parseDay(v));
        } catch { missing.push(e); }
      }
      saved = new Map(flatten(truck));
      lost = missing;
      sweep();
      return { truck, lost: lost.length, blocked: false, aside: hasAside() };
    },

    /** False when nothing changed on disk; the caller must not show the change as saved. */
    save(truck: Truck): boolean {
      if (blocked) return false;
      const rev = index.rev + 1;
      const keys = new Map(index.entries.map((e) => [e.id, e.key]));
      const records = flatten(truck);
      const current = new Set(records.map(([id]) => id));
      const keptLost = lost.filter((e) => !current.has(e.id));
      const written: string[] = [];
      let next: Index;
      try {
        const entries = records.map(([id, record]): Entry => {
          const kept = keys.get(id);
          if (kept !== undefined && saved.get(id) === record) return { id, key: kept };
          const key = dataKey(id, rev);
          written.push(key);
          kv.set(key, JSON.stringify(record));
          return { id, key };
        });
        next = { rev, entries: [...entries, ...keptLost] };
        kv.set(INDEX, JSON.stringify(next));
      } catch {
        discard(written);
        return false;
      }
      const inUse = new Set(next.entries.map((e) => e.key));
      const untouchable = new Set(lost.map((e) => e.key));
      const old = index.entries.filter((e) => !inUse.has(e.key) && !untouchable.has(e.key));
      index = next;
      saved = new Map(records);
      lost = keptLost;
      discard(old.map((e) => e.key));
      return true;
    },

    /** Deletes everything, including data that could not be read or was set aside. */
    erase(): boolean {
      if (blocked) return false;
      const next: Index = { rev: index.rev + 1, entries: [] };
      try {
        // Set-aside copies go first: while one exists, the sweep keeps everything it might refer to.
        for (const k of kv.keys()) if (k.startsWith(ASIDE)) kv.remove(k);
        kv.set(INDEX, JSON.stringify(next));
      } catch {
        return false;
      }
      index = next;
      saved = new Map();
      lost = [];
      try { discard(kv.keys().filter((k) => k.startsWith(DATA))); } catch { /* swept at the next launch */ }
      return true;
    },

    /** How many unreadable records remain set aside. */
    lostCount: (): number => lost.length,

    /** Keeps a copy of the unreadable index, then starts empty. The data stays on disk. */
    setAside(): SetAside {
      try {
        const raw = kv.get(INDEX);
        try {
          if (raw !== null) parseIndex(raw);
          return 'readable';
        } catch { /* still unreadable: set it aside */ }
        const keys = kv.keys();
        if (!keys.some((k) => k.startsWith(ASIDE) && kv.get(k) === raw)) kv.set(kv.get(ASIDE) === null ? ASIDE : `${ASIDE}.${Date.now()}.${keys.length}`, raw!);
        // Start above any earlier revision so new keys cannot collide with the data left behind.
        const next: Index = { rev: Date.now(), entries: [] };
        kv.set(INDEX, JSON.stringify(next));
        index = next;
        saved = new Map();
        lost = [];
        blocked = false;
        return 'aside';
      } catch {
        return 'failed';
      }
    },
  };
}
