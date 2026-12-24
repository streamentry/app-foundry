import {
  parseBed,
  parseContainer,
  parseCrop,
  parseDispatch,
  parseOutlet,
  parsePick,
  checkFarm,
} from './backup.ts';
import { dayOf, monthOf } from './dates.ts';
import { EMPTY_FARM } from './farm.ts';
import type { Dispatch, Farm, Pick } from './types.ts';

/** The part of a synchronous key-value store the ledger needs. Each call is atomic on its own. */
export interface KV {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): readonly string[];
}

export interface Loaded {
  readonly farm: Farm;
  /** Saved data exists but cannot be read. Nothing is written until it is set aside. */
  readonly blocked: boolean;
}
export interface Ledger {
  load(): Loaded;
  /** False, with nothing changed, when the device refused the write or the ledger is blocked. */
  save(farm: Farm): boolean;
  /** Keeps the unreadable data on the device and lets the app start again. */
  setAside(): boolean;
  hasAside(): boolean;
  /** Removes everything the ledger ever wrote, readable or not. */
  erase(): boolean;
}

const INDEX = 'furrowlot.index.v1';
const ASIDE = `${INDEX}.unreadable`;
const PART = 'furrowlot.part.v1.';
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

/** The farm as texts: the lists that change rarely, then one part for each month with crates or sent entries. */
export function split(farm: Farm): Parts {
  const { beds, crops, containers, outlets } = farm;
  const months = new Map<string, { picks: Pick[]; dispatches: Dispatch[] }>();
  const month = (name: string) => {
    const found = months.get(name) ?? { picks: [], dispatches: [] };
    months.set(name, found);
    return found;
  };
  for (const p of farm.picks) month(monthOf(p.day)).picks.push(p);
  for (const d of farm.dispatches) month(monthOf(dayOf(d.at))).dispatches.push(d);
  const parts: Record<string, string> = {
    [SETUP]: JSON.stringify({ beds, crops, containers, outlets }),
  };
  for (const [name, part] of months) parts[name] = JSON.stringify(part);
  return parts;
}

const items = (v: unknown): unknown[] => {
  if (!Array.isArray(v)) throw new Error('part');
  return v;
};
function join(texts: Parts): Farm {
  const setup = JSON.parse(texts[SETUP] ?? 'null') as Record<string, unknown> | null;
  if (typeof setup !== 'object' || setup === null) throw new Error('setup');
  const picks: Pick[] = [];
  const dispatches: Dispatch[] = [];
  for (const name of Object.keys(texts)
    .filter((n) => n !== SETUP)
    .sort()) {
    const part = JSON.parse(texts[name]!) as Record<string, unknown> | null;
    if (typeof part !== 'object' || part === null) throw new Error('part');
    picks.push(...items(part.picks).map(parsePick));
    dispatches.push(...items(part.dispatches).map(parseDispatch));
  }
  return checkFarm({
    beds: items(setup.beds).map(parseBed),
    crops: items(setup.crops).map(parseCrop),
    containers: items(setup.containers).map(parseContainer),
    outlets: items(setup.outlets).map(parseOutlet),
    picks: picks.sort((a, b) => a.at - b.at),
    dispatches: dispatches.sort((a, b) => a.at - b.at),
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
        return { farm: EMPTY_FARM, blocked };
      }
      const read = parseIndex(raw);
      const found: Record<string, string> = {};
      for (const [name, key] of Object.entries(read.parts)) {
        const text = kv.get(key);
        if (text === null) throw new Error('missing part');
        found[name] = text;
      }
      const farm = join(found);
      index = read;
      texts = found;
      return { farm, blocked };
    } catch {
      blocked = true;
      return { farm: EMPTY_FARM, blocked };
    }
  }

  function save(farm: Farm): boolean {
    if (blocked) return false;
    const next = split(farm);
    const rev = index.rev + 1;
    const parts: Record<string, string> = {};
    const written: string[] = [];
    try {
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
    try {
      for (const key of kv.keys())
        if (key.startsWith(INDEX) || key.startsWith(PART)) kv.remove(key);
      index = { rev: index.rev, parts: {} };
      texts = {};
      blocked = false;
      return true;
    } catch {
      return false;
    }
  }

  return { load, save, setAside, hasAside, erase };
}
