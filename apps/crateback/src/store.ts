import { useSyncExternalStore } from 'react';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import type { BackupFailure } from './domain/backup.ts';
import { dayOf } from './domain/days.ts';
import { EMPTY_BOOK } from './domain/ledger.ts';
import { EMPTY_MEMORY, readMemory, type Memory } from './domain/memory.ts';
import { bookFromParts, changedParts, HEAD, type Part } from './domain/parts.ts';
import { sampleBook, SAMPLE_SETTINGS } from './domain/sample.ts';
import { DEFAULT_SETTINGS, readSettings, type Settings } from './domain/settings.ts';
import type { Book } from './domain/types.ts';

/** What is on screen is always what is saved: a change the phone refused to write is refused here too. */
export type Snapshot = {
  readonly status: 'loading' | 'ready' | 'failed';
  /** Why the saved book could not be used; 'storage' when the phone would not open it. */
  readonly failure: BackupFailure | 'storage' | null;
  readonly book: Book;
  readonly settings: Settings;
  readonly memory: Memory;
  /** Unreadable rows were set aside and are still on the phone. */
  readonly aside: boolean;
  /** The saved settings could not be read at this start, so the usual ones are in use. */
  readonly settingsReset: boolean;
  /** The stop booked a moment ago, while it can be undone in one tap. */
  readonly justBooked: string | null;
};

type Change = { readonly book?: Book; readonly settings?: Settings; readonly memory?: Memory };

const SETTINGS = 'settings';
const MEMORY = 'memory';
const MONTHS = 'lines:';
const ASIDE = 'aside:';

let snap: Snapshot = {
  status: 'loading',
  failure: null,
  book: EMPTY_BOOK,
  settings: DEFAULT_SETTINGS,
  memory: EMPTY_MEMORY,
  aside: false,
  settingsReset: false,
  justBooked: null,
};
let db: SQLiteDatabase | null = null;
/** Screenshot builds: the sample round is shown and nothing is read, written or scheduled. */
export const isDemo = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

const listeners = new Set<() => void>();
const emit = (next: Partial<Snapshot>): void => {
  snap = { ...snap, ...next };
  for (const l of listeners) l();
};
const fail = (failure: Snapshot['failure']): void => emit({ status: 'failed', failure });

export const getSnapshot = (): Snapshot => snap;

function open(): SQLiteDatabase {
  if (db !== null) return db;
  const opened = openDatabaseSync('crateback.db');
  opened.execSync(
    'CREATE TABLE IF NOT EXISTS parts (key TEXT PRIMARY KEY NOT NULL, text TEXT NOT NULL)',
  );
  db = opened;
  return opened;
}

function storedSettings(text: string | undefined): Settings | null {
  if (text === undefined) return DEFAULT_SETTINGS;
  try {
    return readSettings(JSON.parse(text));
  } catch {
    return null;
  }
}

const isAside = (row: Part): boolean => row.key.startsWith(ASIDE);
const isBook = (row: Part): boolean => row.key === HEAD || row.key.startsWith(MONTHS);
const allRows = (): readonly Part[] => open().getAllSync<Part>('SELECT key, text FROM parts');
const rename = (file: SQLiteDatabase, key: string): void => {
  file.runSync('UPDATE parts SET key = ? WHERE key = ?', `${ASIDE}${Date.now()}:${key}`, key);
};

/**
 * Reads everything. A book that cannot be read stops the app, and nothing will be written over it. Unreadable
 * settings alone do not: the usual ones are used, and the old row is set aside before new ones are written.
 */
export function load(): void {
  if (isDemo) {
    emit({
      status: 'ready',
      book: sampleBook(dayOf(new Date())),
      settings: SAMPLE_SETTINGS,
      memory: { ...EMPTY_MEMORY, answer: 'no' },
    });
    return;
  }
  let rows: readonly Part[];
  try {
    rows = allRows();
  } catch {
    return fail('storage');
  }
  const text = (key: string): string | undefined => rows.find((r) => r.key === key)?.text;
  const read = bookFromParts(rows.filter(isBook));
  if (!read.ok) return fail(read.reason);
  const settings = storedSettings(text(SETTINGS));
  emit({
    status: 'ready',
    failure: null,
    book: read.book,
    settings: settings ?? DEFAULT_SETTINGS,
    settingsReset: settings === null,
    aside: rows.some(isAside),
    memory: readMemory(text(MEMORY) ?? null),
  });
}

/** Writes in one transaction, then shows. False means that nothing was written and nothing changed. */
export function commit(change: Change): boolean {
  if (snap.status !== 'ready') return false;
  if (!isDemo) {
    try {
      const parts =
        change.book === undefined
          ? { write: [], remove: [] }
          : changedParts(snap.book, change.book);
      const write: Part[] = [...parts.write];
      if (change.settings !== undefined)
        write.push({ key: SETTINGS, text: JSON.stringify(change.settings) });
      if (change.memory !== undefined)
        write.push({ key: MEMORY, text: JSON.stringify(change.memory) });
      const file = open();
      const damaged = change.settings !== undefined && snap.settingsReset;
      file.withTransactionSync(() => {
        if (damaged) rename(file, SETTINGS);
        for (const p of write)
          file.runSync('INSERT OR REPLACE INTO parts (key, text) VALUES (?, ?)', p.key, p.text);
        for (const key of parts.remove) file.runSync('DELETE FROM parts WHERE key = ?', key);
      });
      emit({ ...change, ...(damaged ? { settingsReset: false, aside: true } : {}) });
      return true;
    } catch {
      return false;
    }
  }
  emit(change);
  return true;
}

/**
 * Puts the unreadable book under another name, where it stays on the phone, and starts an empty one. Reads again
 * first: a book that turns out to be fine is simply opened. A book from a newer app is never set aside.
 */
export function setAside(): boolean {
  if (snap.status !== 'failed') return false;
  load();
  if (snap.status !== 'failed') return true;
  if (snap.failure === 'newer_version' || snap.failure === 'storage') return false;
  try {
    const file = open();
    const keys = allRows()
      .filter(isBook)
      .map((r) => r.key);
    file.withTransactionSync(() => {
      for (const key of keys) rename(file, key);
    });
  } catch {
    return false;
  }
  load();
  return getSnapshot().status === 'ready';
}

/** The rows the app could not read, as they are, for someone to look at. Null when there are none or none can be read. */
export function unreadableText(): string | null {
  try {
    const rows = allRows().filter((r) => isAside(r) || (snap.status === 'failed' && isBook(r)));
    return rows.length === 0
      ? null
      : JSON.stringify({ app: 'crateback', kind: 'unreadable', rows }, null, 1);
  } catch {
    return null;
  }
}

export const markBooked = (justBooked: string | null): void => {
  if (snap.justBooked !== justBooked) emit({ justBooked });
};

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useBook = (): Snapshot => useSyncExternalStore(subscribe, getSnapshot);
