import { useSyncExternalStore } from 'react';
import { File } from 'expo-file-system';
import { defaultDatabaseDirectory, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { dayOf, isDay, addDays } from '../domain/days.ts';
import { DEFAULT_HOUSE, mendIds } from '../domain/house.ts';
import { NO_MEMORY, readMemory, type NudgeMemory } from '../domain/nudgeMemory.ts';
import { readHouse, readRecital } from '../domain/read.ts';
import { sampleRecital } from '../domain/sample.ts';
import { DEFAULT_SETTINGS, readSettings, type Settings } from '../domain/settings.ts';
import {
  LIMITS,
  type Book,
  type Day,
  type House,
  type Item,
  type Recital,
} from '../domain/types.ts';

/**
 * One row per recital, with the version before the last change beside it. A tap on the day of the recital writes one small
 * row. When a row cannot be read, it is copied aside word for word and the version before it takes its place; the other
 * recitals never notice.
 */
const FORMAT = 1;
const BOOK = 'wingcall.db';

export type Trouble = 'newer' | 'storage';
type Steps = readonly (readonly Item[])[];
export type State = {
  readonly phase: 'opening' | 'ready' | 'stuck';
  readonly trouble: Trouble | null;
  readonly recitals: readonly Recital[];
  readonly house: House;
  readonly settings: Settings;
  /** Settings were there and could not be read. */
  readonly settingsLost: boolean;
  readonly memory: NudgeMemory;
  /** Texts that could not be read and are still kept. */
  readonly aside: number;
  /** Day of the last backup that was handed over or taken in. */
  readonly copiedOn: Day | null;
  /** Running orders to go back to, by recital. In memory only. */
  readonly past: Readonly<Record<string, Steps>>;
};
export type Change = {
  readonly recital?: Recital;
  readonly remove?: string;
  readonly house?: House;
  readonly settings?: Settings;
  readonly memory?: NudgeMemory;
  readonly copiedOn?: Day;
  /** Everything at once, from a backup. */
  readonly book?: Book;
};
export type Outcome = 'saved' | 'full' | 'refused' | 'many';

/** Builds for store pictures: the sample, and nothing is read, written or scheduled. */
export const isDemo = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

const CLOSED: State = {
  phase: 'opening',
  trouble: null,
  recitals: [],
  house: DEFAULT_HOUSE,
  settings: DEFAULT_SETTINGS,
  settingsLost: false,
  memory: NO_MEMORY,
  aside: 0,
  copiedOn: null,
  past: {},
};
let state = CLOSED;
let handle: SQLiteDatabase | null = null;
const listeners = new Set<() => void>();

const set = (next: Partial<State>): void => {
  state = { ...state, ...next };
  for (const tell of listeners) tell();
};
export const current = (): State => state;
const subscribe = (tell: () => void): (() => void) => {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
};
export const useStore = (): State => useSyncExternalStore(subscribe, current);
export const setPast = (id: string, steps: Steps): void =>
  set({ past: { ...state.past, [id]: steps } });

/** For tests: what is left of the app after it was killed. */
export function forget(): void {
  state = CLOSED;
  handle = null;
}

function db(): SQLiteDatabase {
  if (handle) return handle;
  const opened = openDatabaseSync(BOOK);
  opened.execSync(`
    CREATE TABLE IF NOT EXISTS recitals (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL, prior TEXT);
    CREATE TABLE IF NOT EXISTS desk (name TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS aside (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, body TEXT NOT NULL);
    INSERT OR IGNORE INTO desk (name, body) VALUES ('format', '${FORMAT}');`);
  handle = opened;
  return opened;
}
const putDesk = (on: SQLiteDatabase, name: string, value: unknown): void => {
  on.runSync('INSERT OR REPLACE INTO desk (name, body) VALUES (?, ?)', name, JSON.stringify(value));
};
const putAside = (on: SQLiteDatabase, name: string, body: string): void => {
  on.runSync('INSERT INTO aside (name, body) VALUES (?, ?)', name, body);
};

function parse(text: string | null | undefined): unknown {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return undefined;
  }
}

type RecitalRow = { readonly id: string; readonly body: string; readonly prior: string | null };

/** The table of setups. A lost one is started again, with a place for every setup that the recitals mention. */
function openHouse(
  on: SQLiteDatabase,
  body: string | undefined,
  rows: readonly RecitalRow[],
): House {
  if (body === undefined) return DEFAULT_HOUSE;
  const read = readHouse(parse(body));
  if (read.ok) return read.value;
  const mentioned = rows.flatMap((r) =>
    [...r.body.matchAll(/"setupId":"([^"\\]{1,80})"/g)].map((m) => m[1] ?? ''),
  );
  const mended = mendIds(
    DEFAULT_HOUSE,
    new Set(mentioned.slice(0, LIMITS.items * LIMITS.recitals)),
  );
  putAside(on, 'house', body);
  putDesk(on, 'house', mended);
  return mended;
}

function openRecital(on: SQLiteDatabase, row: RecitalRow, house: House): Recital | null {
  const read = readRecital(parse(row.body), house);
  if (read.ok && read.value.id === row.id) return read.value;
  putAside(on, row.id, row.body);
  const prior = readRecital(parse(row.prior), house);
  if (prior.ok && prior.value.id === row.id && row.prior !== null) {
    on.runSync('UPDATE recitals SET body = ?, prior = NULL WHERE id = ?', row.prior, row.id);
    return prior.value;
  }
  if (row.prior !== null) putAside(on, row.id, row.prior);
  on.runSync('DELETE FROM recitals WHERE id = ?', row.id);
  return null;
}

function openAll(on: SQLiteDatabase, desk: ReadonlyMap<string, string>): Partial<State> {
  const rows = on.getAllSync<RecitalRow>('SELECT id, body, prior FROM recitals ORDER BY rowid');
  const house = openHouse(on, desk.get('house'), rows);
  const recitals = rows.flatMap((r) => openRecital(on, r, house) ?? []);
  const saved = desk.get('settings');
  const settings = saved === undefined ? DEFAULT_SETTINGS : readSettings(parse(saved));
  const copied = parse(desk.get('copied'));
  return {
    recitals,
    house,
    settings: settings ?? DEFAULT_SETTINGS,
    settingsLost: settings === null,
    memory: readMemory(desk.get('memory') ?? null),
    copiedOn: isDay(copied) ? copied : null,
    aside: on.getAllSync('SELECT id FROM aside').length,
  };
}

export function open(): void {
  if (isDemo) {
    set({ phase: 'ready', recitals: [sampleRecital(addDays(dayOf(new Date()), 12))] });
    return;
  }
  try {
    const on = db();
    const desk = new Map(
      on
        .getAllSync<{ name: string; body: string }>('SELECT name, body FROM desk')
        .map((r) => [r.name, r.body]),
    );
    if (Number(desk.get('format')) > FORMAT) {
      set({ phase: 'stuck', trouble: 'newer' });
      return;
    }
    let found: Partial<State> = {};
    on.withTransactionSync(() => {
      found = openAll(on, desk);
    });
    set({ ...found, phase: 'ready', trouble: null });
  } catch {
    set({ phase: 'stuck', trouble: 'storage' });
  }
}

const putRecital = (on: SQLiteDatabase, r: Recital): void => {
  on.runSync(
    `INSERT INTO recitals (id, body, prior) VALUES (?, ?, NULL)
     ON CONFLICT (id) DO UPDATE SET prior = body, body = excluded.body`,
    r.id,
    JSON.stringify(r),
  );
};

function write(on: SQLiteDatabase, c: Change): void {
  if (c.book) {
    on.runSync('DELETE FROM recitals');
    putDesk(on, 'house', c.book.house);
    for (const r of c.book.recitals) putRecital(on, r);
  }
  if (c.recital) putRecital(on, c.recital);
  if (c.remove !== undefined) on.runSync('DELETE FROM recitals WHERE id = ?', c.remove);
  if (c.house) putDesk(on, 'house', c.house);
  if (c.settings) putDesk(on, 'settings', c.settings);
  if (c.memory) putDesk(on, 'memory', c.memory);
  if (c.copiedOn) putDesk(on, 'copied', c.copiedOn);
}

function recitalsAfter(c: Change): readonly Recital[] {
  const { recital, remove } = c;
  const now = c.book?.recitals ?? state.recitals;
  const left = remove === undefined ? now : now.filter((r) => r.id !== remove);
  if (!recital) return left;
  return left.some((r) => r.id === recital.id)
    ? left.map((r) => (r.id === recital.id ? recital : r))
    : [...left, recital];
}

/** Writes first and shows afterwards. Anything but `saved`: nothing has changed, neither here nor there. */
export function save(c: Change): Outcome {
  if (state.phase !== 'ready') return 'refused';
  const house = c.book?.house ?? c.house ?? state.house;
  const recitals = recitalsAfter(c);
  // What could not be read back is never written.
  if (c.recital && !readRecital(c.recital, house).ok) return 'refused';
  if (c.house && !readHouse(c.house).ok) return 'refused';
  if (recitals.length > LIMITS.recitals) return 'many';
  if (!isDemo) {
    try {
      const on = db();
      on.withTransactionSync(() => write(on, c));
    } catch {
      return 'full';
    }
  }
  set({
    recitals,
    house,
    ...(c.settings ? { settings: c.settings, settingsLost: false } : {}),
    ...(c.memory ? { memory: c.memory } : {}),
    ...(c.copiedOn ? { copiedOn: c.copiedOn } : {}),
    ...(c.book ? { past: {} } : {}),
  });
  return 'saved';
}

/**
 * For a book that does not open at all. Its files get another name and stay on the phone, and an empty book is begun, so that
 * a backup can be restored. Only ever called after a question.
 */
export function startOver(): boolean {
  if (state.trouble !== 'storage') return false;
  try {
    handle?.closeSync();
    handle = null;
    const folder = String(defaultDatabaseDirectory).replace(/^(?!file:)/, 'file://');
    const damaged = `wingcall-damaged-${Date.now()}.db`;
    for (const end of ['', '-wal', '-shm']) {
      const file = new File(folder, `${BOOK}${end}`);
      if (file.exists) file.moveSync(new File(folder, `${damaged}${end}`));
    }
  } catch {
    return false;
  }
  open();
  return state.phase === 'ready';
}

/** What was put aside, word for word, for somebody to look at. */
export function asideText(): string | null {
  try {
    const rows = db().getAllSync<{ name: string; body: string }>('SELECT name, body FROM aside');
    return rows.length === 0 ? null : JSON.stringify({ app: 'wingcall', kind: 'damaged', rows });
  } catch {
    return null;
  }
}
export function clearAside(): boolean {
  try {
    db().runSync('DELETE FROM aside');
  } catch {
    return false;
  }
  set({ aside: 0 });
  return true;
}
