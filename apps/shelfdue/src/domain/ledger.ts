import { checkShop, parseAction, parseBatch, parseProduct, parseSection } from './backup.ts';
import { monthOf } from './dates.ts';
import { EMPTY_SHOP } from './shop.ts';
import type { Action, Batch, Shop } from './types.ts';

/** The part of a synchronous key-value store the ledger needs. Each call is atomic on its own. */
export interface KV {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): readonly string[];
}

export interface Loaded {
  readonly shop: Shop;
  /** Saved data exists but cannot be read. Nothing is written until it is set aside. */
  readonly blocked: boolean;
}
export interface Ledger {
  load(): Loaded;
  /** False, with nothing changed, when the device refused the write or the ledger is blocked. */
  save(shop: Shop): boolean;
  /** Keeps the unreadable data on the device and lets the app start again. */
  setAside(): boolean;
  hasAside(): boolean;
  /** Removes everything the ledger ever wrote, readable or not. */
  erase(): boolean;
}

const INDEX = 'shelfdue.index.v1';
const ASIDE = `${INDEX}.unreadable`;
const PART = 'shelfdue.part.v1.';
const SETUP = 'setup';

/** The index names the key of every part. Writing it is the moment a save takes effect. */
interface Index {
  readonly rev: number;
  readonly parts: Readonly<Record<string, string>>;
}
type Parts = Readonly<Record<string, string>>;

function parseIndex(raw: string): Index {
  const v = JSON.parse(raw) as { rev?: unknown; parts?: unknown } | null;
  if (typeof v !== 'object' || v === null || !Number.isSafeInteger(v.rev)) throw new Error('index');
  if (typeof v.parts !== 'object' || v.parts === null || Array.isArray(v.parts))
    throw new Error('index');
  const parts: Record<string, string> = {};
  for (const [name, key] of Object.entries(v.parts)) {
    if (typeof key !== 'string' || !key.startsWith(PART)) throw new Error('index');
    parts[name] = key;
  }
  return { rev: v.rev as number, parts };
}

/**
 * The shop as texts: sections and products together, then one part per month, holding the batches logged in that
 * month with everything entered against them. A day's work rewrites the months of the batches it touched, not the year.
 */
export function split(shop: Shop): Parts {
  const months = new Map<string, { batches: Batch[]; actions: Action[] }>();
  const monthOfBatch = new Map<string, string>();
  for (const b of shop.batches) {
    const name = monthOf(b.addedDay);
    monthOfBatch.set(b.id, name);
    const part = months.get(name) ?? { batches: [], actions: [] };
    months.set(name, part);
    part.batches.push(b);
  }
  for (const a of shop.actions) {
    const name = monthOfBatch.get(a.batchId);
    if (name) months.get(name)?.actions.push(a);
  }
  const parts: Record<string, string> = {
    [SETUP]: JSON.stringify({ sections: shop.sections, products: shop.products }),
  };
  for (const [name, part] of months) parts[name] = JSON.stringify(part);
  return parts;
}

const items = (v: unknown): unknown[] => {
  if (!Array.isArray(v)) throw new Error('part');
  return v;
};
function join(texts: Parts): Shop {
  const setup = JSON.parse(texts[SETUP] ?? 'null') as Record<string, unknown> | null;
  if (typeof setup !== 'object' || setup === null) throw new Error('setup');
  const batches: Batch[] = [];
  const actions: Action[] = [];
  for (const name of Object.keys(texts)
    .filter((n) => n !== SETUP)
    .sort()) {
    const part = JSON.parse(texts[name]!) as Record<string, unknown> | null;
    if (typeof part !== 'object' || part === null) throw new Error('part');
    batches.push(...items(part.batches).map(parseBatch));
    actions.push(...items(part.actions).map(parseAction));
  }
  return checkShop({
    sections: items(setup.sections).map(parseSection),
    products: items(setup.products).map(parseProduct),
    batches: batches.sort((a, b) => a.addedAt - b.addedAt),
    actions: actions.sort((a, b) => a.at - b.at),
  });
}

export function createLedger(kv: KV): Ledger {
  let index: Index = { rev: 0, parts: {} };
  let texts: Parts = {};
  let blocked = false;
  const quiet = (work: () => void): boolean => {
    try {
      work();
      return true;
    } catch {
      return false;
    }
  };
  /** Above every revision a key on the device was written at, so a new key never lands on an old one. */
  const highestRev = (): number =>
    kv
      .keys()
      .reduce(
        (max, k) =>
          k.startsWith(PART) ? Math.max(max, Number(k.slice(k.lastIndexOf('.') + 1)) || 0) : max,
        index.rev,
      );

  function load(): Loaded {
    index = { rev: 0, parts: {} };
    texts = {};
    blocked = false;
    try {
      const raw = kv.get(INDEX);
      if (raw === null) {
        index = { rev: highestRev(), parts: {} };
        return { shop: EMPTY_SHOP, blocked };
      }
      const read = parseIndex(raw);
      const found: Record<string, string> = {};
      for (const [name, key] of Object.entries(read.parts)) {
        const text = kv.get(key);
        if (text === null) throw new Error('missing part');
        found[name] = text;
      }
      const shop = join(found);
      index = read;
      texts = found;
      return { shop, blocked };
    } catch {
      blocked = true;
      return { shop: EMPTY_SHOP, blocked };
    }
  }

  function save(shop: Shop): boolean {
    if (blocked) return false;
    const next = split(shop);
    const written: string[] = [];
    let rev = index.rev;
    const parts: Record<string, string> = {};
    try {
      rev = highestRev() + 1;
      for (const [name, text] of Object.entries(next)) {
        const old = index.parts[name];
        if (old !== undefined && texts[name] === text) {
          parts[name] = old;
          continue;
        }
        const key = `${PART}${name}.${rev}`;
        kv.set(key, text);
        written.push(key);
        parts[name] = key;
      }
      kv.set(INDEX, JSON.stringify({ rev, parts }));
    } catch {
      for (const key of written) quiet(() => kv.remove(key));
      return false;
    }
    const kept = new Set(Object.values(parts));
    for (const key of Object.values(index.parts)) if (!kept.has(key)) quiet(() => kv.remove(key));
    index = { rev, parts };
    texts = next;
    return true;
  }

  function setAside(): boolean {
    try {
      const raw = kv.get(INDEX);
      if (raw !== null) {
        kv.set(ASIDE, raw);
        kv.remove(INDEX);
      }
      return true;
    } catch {
      return false;
    }
  }

  const hasAside = (): boolean => {
    try {
      return kv.get(ASIDE) !== null;
    } catch {
      return false;
    }
  };

  function erase(): boolean {
    // The index goes first: without it the parts are orphans, never a log that points at missing parts.
    try {
      kv.remove(INDEX);
    } catch {
      return false;
    }
    index = { rev: index.rev, parts: {} };
    texts = {};
    blocked = false;
    try {
      for (const key of kv.keys())
        if (key.startsWith(INDEX) || key.startsWith(PART)) quiet(() => kv.remove(key));
    } catch {
      // Listing failed: the log itself is gone, and leftovers are removed by the next erase.
    }
    return true;
  }

  return { load, save, setAside, hasAside, erase };
}
