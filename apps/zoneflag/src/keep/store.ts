import { useSyncExternalStore } from 'react';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { EMPTY_MEMORY, readMemory, type Memory } from '../nudge/memory.ts';
import { checkSettings, DEFAULT_SETTINGS, type Settings } from '../settings.ts';
import { EMPTY_YARD } from '../yard/change.ts';
import { dayOf } from '../yard/day.ts';
import type { Yard } from '../yard/types.ts';
import { demoYard } from './demo.ts';
import { changes, yardOf, type Row } from './rows.ts';

/** Why the saved yard cannot be shown. Nothing is written while one of these holds. */
export type Shut = 'phone' | 'damaged' | 'newer';
export type Kept = {
  readonly state: 'closed' | 'open' | Shut;
  readonly yard: Yard;
  readonly settings: Settings;
  readonly memory: Memory;
  /** The saved settings were damaged and the usual ones are in use. */
  readonly settingsLost: boolean;
  /** Earlier yards that could not be read are still on this phone, and so are their pictures. */
  readonly laidAside: boolean;
};
type Change = {
  readonly yard?: Yard;
  readonly settings?: Settings;
  readonly memory?: Memory;
};

/** Store screenshots: a made-up yard is shown, and nothing is read, written or planned. */
export const isDemo = process.env.EXPO_PUBLIC_DEMO_SEED === '1';
const FORMAT = 1;

let kept: Kept = {
  state: 'closed',
  yard: EMPTY_YARD,
  settings: DEFAULT_SETTINGS,
  memory: EMPTY_MEMORY,
  settingsLost: false,
  laidAside: false,
};
let file: SQLiteDatabase | null = null;
const watchers = new Set<() => void>();
const show = (next: Partial<Kept>): void => {
  kept = { ...kept, ...next };
  watchers.forEach((tell) => tell());
};

export const now = (): Kept => kept;
const watch = (tell: () => void): (() => void) => {
  watchers.add(tell);
  return () => void watchers.delete(tell);
};
export const useKept = (): Kept => useSyncExternalStore(watch, now);

function database(): SQLiteDatabase {
  if (file === null) {
    const opened = openDatabaseSync('zoneflag.db');
    opened.execSync(
      'CREATE TABLE IF NOT EXISTS things (seq INTEGER PRIMARY KEY, kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, UNIQUE (kind, id)); CREATE TABLE IF NOT EXISTS notes (name TEXT PRIMARY KEY, body TEXT NOT NULL)',
    );
    file = opened;
  }
  return file;
}
type Note = { readonly name: string; readonly body: string };
const note = (db: SQLiteDatabase, name: string, body: string): void =>
  void db.runSync('INSERT OR REPLACE INTO notes (name, body) VALUES (?, ?)', name, body);

const parsed = (text: string | undefined): unknown => {
  try {
    return text === undefined ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Reads everything. A yard that cannot be read stays as it is on the phone and is not written over. */
export function open(): void {
  if (isDemo) {
    show({
      state: 'open',
      yard: demoYard(dayOf(Date.now())),
      memory: { ...EMPTY_MEMORY, answer: 'no' },
    });
    return;
  }
  try {
    const db = database();
    const notes = new Map(
      db.getAllSync<Note>('SELECT name, body FROM notes').map((n) => [n.name, n.body] as const),
    );
    const rows = db.getAllSync<Row>('SELECT kind, id, body FROM things ORDER BY seq');
    const laidAside =
      db.getAllSync("SELECT name FROM sqlite_master WHERE name GLOB 'things_aside_*'").length > 0;
    if (Number(notes.get('format') ?? FORMAT) > FORMAT) return show({ state: 'newer', laidAside });
    const yard = yardOf(rows);
    if (yard === null) return show({ state: 'damaged', laidAside });
    const saved = notes.get('settings');
    const settings = saved === undefined ? DEFAULT_SETTINGS : checkSettings(parsed(saved));
    show({
      state: 'open',
      yard,
      settings: settings ?? DEFAULT_SETTINGS,
      settingsLost: settings === null,
      memory: readMemory(notes.get('memory') ?? null, Date.now()),
      laidAside,
    });
  } catch {
    show({ state: 'phone' });
  }
}

/**
 * Writes in one transaction and shows the change only when it is on the phone. False: nothing was written and nothing
 * changed. `anew` writes every row again, for a yard that comes out of a backup.
 */
export function save(change: Change, anew = false): boolean {
  if (kept.state !== 'open') return false;
  if (!isDemo) {
    const { yard, settings, memory } = change;
    const { put, drop } = changes(anew ? EMPTY_YARD : kept.yard, yard ?? kept.yard);
    try {
      const db = database();
      db.withTransactionSync(() => {
        if (anew) db.runSync('DELETE FROM things');
        for (const { kind, id } of drop)
          db.runSync('DELETE FROM things WHERE kind = ? AND id = ?', kind, id);
        for (const { kind, id, body } of put)
          db.runSync(
            'INSERT INTO things (kind, id, body) VALUES (?, ?, ?) ON CONFLICT (kind, id) DO UPDATE SET body = excluded.body',
            kind,
            id,
            body,
          );
        if (settings !== undefined) note(db, 'settings', JSON.stringify(settings));
        if (memory !== undefined) note(db, 'memory', JSON.stringify(memory));
        note(db, 'format', String(FORMAT));
      });
    } catch {
      return false;
    }
  }
  show({ ...change, ...(change.settings === undefined ? {} : { settingsLost: false }) });
  return true;
}

/** Everything that could not be read, exactly as it is stored, for somebody who can look at it. */
export function rawRows(): string | null {
  try {
    const db = database();
    const names = db
      .getAllSync<{ name: string }>("SELECT name FROM sqlite_master WHERE name GLOB 'things*'")
      .map((t) => t.name)
      .filter((name) => /^things(_aside_\d+)?$/.test(name));
    const tables = names.map((name) => ({
      name,
      rows: db.getAllSync<Row>(`SELECT kind, id, body FROM ${name} ORDER BY seq`),
    }));
    return JSON.stringify({ app: 'zoneflag', kind: 'unreadable', tables }, null, 1);
  } catch {
    return null;
  }
}

/** Lays a damaged yard aside under another name and starts an empty one. The damaged one stays on the phone. */
export function startAnew(): boolean {
  if (kept.state !== 'damaged') return false;
  try {
    const db = database();
    db.withTransactionSync(() => {
      db.execSync(`ALTER TABLE things RENAME TO things_aside_${Date.now()}`);
    });
    // The next opening makes a new table.
    file = null;
  } catch {
    return false;
  }
  open();
  return now().state === 'open';
}
