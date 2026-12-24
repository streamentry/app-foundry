import { useSyncExternalStore } from 'react';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { inspectHire } from '../core/check.ts';
import { demoHires } from '../core/demo.ts';
import type { Hire } from '../core/hire.ts';
import { BLANK, inspectMemory, type Memory } from '../core/memory.ts';
import { inspectSettings, USUAL, type Settings } from '../core/settings.ts';

/**
 * The shelf: one row for each hire, two for settings and memory, and a list of picture files to delete. A path is put on
 * that list before its file is written and taken off in the same transaction that saves the hire, so a file without a
 * hire is always known, whenever the phone dies.
 */
export type Unread = { readonly id: string; readonly body: string };
export type Shelf = {
  readonly phase: 'ready' | 'broken' | 'newer';
  readonly hires: readonly Hire[];
  readonly unread: readonly Unread[];
  readonly settings: Settings;
  /** The saved settings could not be read; what is shown are the usual ones. */
  readonly settingsLost: boolean;
  readonly memory: Memory;
};
export type Change = {
  readonly put?: readonly Hire[];
  readonly remove?: readonly string[];
  readonly settings?: Settings;
  readonly memory?: Memory;
  /** Picture files to delete, now or at a later start. */
  readonly doom?: readonly string[];
  /** Picture files that belong to a hire now, or are gone. */
  readonly spare?: readonly string[];
};
/** `unsound`: a hire in the change could not be read back later, so it is not written. */
export type Outcome = 'saved' | 'full' | 'closed' | 'unsound';

export const isDemo = process.env.EXPO_PUBLIC_DEMO_SEED === '1';
const SCHEMA = 1;
const EMPTY: Shelf = {
  phase: 'broken',
  hires: [],
  unread: [],
  settings: USUAL,
  settingsLost: false,
  memory: BLANK,
};

let shelf: Shelf = EMPTY;
let db: SQLiteDatabase | null = null;
const listeners = new Set<() => void>();
const show = (next: Shelf): void => {
  shelf = next;
  listeners.forEach((tell) => tell());
};
export const look = (): Shelf => shelf;
const listen = (tell: () => void): (() => void) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};
export const useShelf = (): Shelf => useSyncExternalStore(listen, look, look);

function parse(json: string | null | undefined): unknown {
  try {
    return JSON.parse(json ?? 'null');
  } catch {
    return null;
  }
}

function load(file: SQLiteDatabase): Shelf {
  const version =
    file.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
  if (version > SCHEMA) return { ...EMPTY, phase: 'newer' };
  file.execSync(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS hires (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS kept (name TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS doomed (path TEXT PRIMARY KEY NOT NULL);
    PRAGMA user_version = ${SCHEMA};`);
  const rows = file.getAllSync<Unread>('SELECT id, body FROM hires');
  const read = rows.map((row) => {
    const hire = inspectHire(parse(row.body));
    return { row, hire: hire?.id === row.id ? hire : null };
  });
  const kept = (name: string) =>
    file.getFirstSync<{ value: string }>('SELECT value FROM kept WHERE name = ?', name)?.value;
  const saved = kept('settings');
  const settings = inspectSettings(parse(saved));
  return {
    phase: 'ready',
    hires: read.flatMap(({ hire }) => (hire === null ? [] : [hire])),
    unread: read.flatMap(({ row, hire }) =>
      hire === null ? [{ id: row.id, body: row.body }] : [],
    ),
    settings: settings ?? USUAL,
    settingsLost: saved !== undefined && settings === null,
    memory: inspectMemory(parse(kept('memory'))) ?? BLANK,
  };
}

export function open(): void {
  if (isDemo) {
    show({ ...EMPTY, phase: 'ready', hires: demoHires(Date.now()) });
    return;
  }
  try {
    db = openDatabaseSync('hireshot.db');
    show(load(db));
  } catch {
    // Nothing is created, changed or deleted: the page that says so offers to try again.
    show(EMPTY);
  }
}

function write(file: SQLiteDatabase, change: Change): void {
  const keep = (name: string, value: unknown) =>
    file.runSync(
      'INSERT OR REPLACE INTO kept (name, value) VALUES (?, ?)',
      name,
      JSON.stringify(value),
    );
  for (const id of change.remove ?? []) file.runSync('DELETE FROM hires WHERE id = ?', id);
  for (const hire of change.put ?? [])
    file.runSync(
      'INSERT OR REPLACE INTO hires (id, body) VALUES (?, ?)',
      hire.id,
      JSON.stringify(hire),
    );
  if (change.settings) keep('settings', change.settings);
  if (change.memory) keep('memory', change.memory);
  for (const path of change.doom ?? [])
    file.runSync('INSERT OR IGNORE INTO doomed (path) VALUES (?)', path);
  for (const path of change.spare ?? []) file.runSync('DELETE FROM doomed WHERE path = ?', path);
}

/** Everything in a change is saved, or nothing. The screen follows only what was saved. */
export function commit(change: Change): Outcome {
  if (shelf.phase !== 'ready') return 'closed';
  const put = change.put ?? [];
  if (put.some((hire) => shelf.unread.some((row) => row.id === hire.id))) return 'closed';
  if (put.some((hire) => inspectHire(hire) === null)) return 'unsound';
  if (!isDemo) {
    const file = db;
    if (file === null) return 'closed';
    try {
      file.withTransactionSync(() => write(file, change));
    } catch {
      return 'full';
    }
  }
  const touched = new Set([...(change.remove ?? []), ...put.map((h) => h.id)]);
  const seen = put.length > 0 || (change.remove ?? []).length > 0;
  if (seen || change.settings || change.memory)
    show({
      ...shelf,
      hires: seen ? [...shelf.hires.filter((h) => !touched.has(h.id)), ...put] : shelf.hires,
      settings: change.settings ?? shelf.settings,
      settingsLost: shelf.settingsLost && !change.settings,
      memory: change.memory ?? shelf.memory,
    });
  return 'saved';
}

export function doomedPaths(): readonly string[] {
  if (isDemo || db === null || shelf.phase !== 'ready') return [];
  return db.getAllSync<{ path: string }>('SELECT path FROM doomed').map((row) => row.path);
}
