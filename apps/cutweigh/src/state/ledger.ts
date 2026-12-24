import { useSyncExternalStore } from 'react';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { readTest } from '../domain/check.ts';
import { dayOf, isDay, type Day } from '../domain/days.ts';
import { NO_MEMORY, readMemory, type NudgeMemory } from '../domain/nudgeMemory.ts';
import { sampleTests } from '../domain/sample.ts';
import { firstSettings, readSettings, type Settings } from '../domain/settings.ts';
import type { Test } from '../domain/types.ts';

/**
 * Where the tests are kept: SQLite, one row per test, so that a weight costs one small write however full the book is.
 * A row that cannot be read is never written over. It is counted, and moves to its own table when a backup is restored.
 */
const FORMAT = 1;
const TABLES = `
  CREATE TABLE IF NOT EXISTS tests (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS aside (n INTEGER PRIMARY KEY, body TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS extras (name TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);`;

export type Ledger = {
  readonly phase: 'opening' | 'ready' | 'stuck';
  readonly trouble: 'newer' | 'storage' | null;
  readonly tests: readonly Test[];
  /** Saved tests that cannot be read and are still on the phone. */
  readonly damaged: number;
  readonly settings: Settings;
  readonly settingsLost: boolean;
  readonly memory: NudgeMemory;
  readonly copiedOn: Day | null;
};
export type Change = {
  readonly put?: readonly Test[];
  readonly drop?: string;
  /** The whole book, in place of what is there. */
  readonly all?: readonly Test[];
  readonly settings?: Settings;
  readonly memory?: NudgeMemory;
  readonly copiedOn?: Day;
};
export type Outcome = 'saved' | 'full';

/** A build for store pictures: made-up tests; nothing is read, written or scheduled. */
export const isDemo = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

const phoneLocale = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
};
const blank = (): Ledger => ({
  phase: 'opening',
  trouble: null,
  tests: [],
  damaged: 0,
  settings: firstSettings(phoneLocale()),
  settingsLost: false,
  memory: NO_MEMORY,
  copiedOn: null,
});

let state = blank();
let handle: SQLiteDatabase | null = null;
/** The format note is written once, together with the first thing that is saved. */
let noted = false;
const listeners = new Set<() => void>();

function publish(next: Ledger): void {
  state = next;
  listeners.forEach((tell) => tell());
}
export const current = (): Ledger => state;
function subscribe(tell: () => void): () => void {
  listeners.add(tell);
  return () => listeners.delete(tell);
}
export const useLedger = (): Ledger => useSyncExternalStore(subscribe, current);

/** As if the app had been closed. For tests. */
export function forget(): void {
  handle = null;
  noted = false;
  state = blank();
}

function database(): SQLiteDatabase {
  if (handle === null) {
    const opened = openDatabaseSync('cutweigh.db');
    opened.execSync(TABLES);
    handle = opened;
  }
  return handle;
}

type Row = { readonly id: string; readonly body: string };
function parse(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}
/** A row counts as readable only if it is right in every part and says who it is. */
function testIn(row: Row): Test | null {
  const read = readTest(parse(row.body));
  return read.ok && read.value.id === row.id ? read.value : null;
}
const testRows = (): Row[] =>
  database().getAllSync<Row>('SELECT id, body FROM tests ORDER BY rowid');
const asideBodies = (): string[] =>
  database()
    .getAllSync<{ body: string }>('SELECT body FROM aside ORDER BY n')
    .map((r) => r.body);

/** Reads everything, writes nothing. */
export function open(): void {
  const start = blank();
  if (isDemo) {
    publish({ ...start, phase: 'ready', tests: sampleTests(dayOf(new Date())) });
    return;
  }
  try {
    const extras = new Map(
      database()
        .getAllSync<{ name: string; body: string }>('SELECT name, body FROM extras')
        .map((r) => [r.name, r.body]),
    );
    const format = extras.get('format');
    if (format !== undefined && Number(format) > FORMAT) {
      publish({ ...start, phase: 'stuck', trouble: 'newer' });
      return;
    }
    noted = format !== undefined;
    const rows = testRows().map(testIn);
    const tests = rows.filter((t) => t !== null);
    const saved = extras.get('settings');
    const settings = saved === undefined ? start.settings : readSettings(parse(saved));
    const copiedOn = extras.get('copied');
    publish({
      phase: 'ready',
      trouble: null,
      tests,
      damaged: rows.length - tests.length + asideBodies().length,
      settings: settings ?? start.settings,
      settingsLost: settings === null,
      memory: readMemory(extras.get('nudges') ?? null),
      copiedOn: isDay(copiedOn) ? copiedOn : null,
    });
  } catch {
    publish({ ...start, phase: 'stuck', trouble: 'storage' });
  }
}

const putTest = (db: SQLiteDatabase, test: Test): void => {
  // Not INSERT OR REPLACE, which would move a changed test to the end.
  db.runSync(
    'INSERT INTO tests (id, body) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET body = excluded.body',
    test.id,
    JSON.stringify(test),
  );
};
const putExtra = (db: SQLiteDatabase, name: string, body: string): void => {
  db.runSync('INSERT OR REPLACE INTO extras (name, body) VALUES (?, ?)', name, body);
};

function replaceAll(db: SQLiteDatabase, tests: readonly Test[]): void {
  for (const row of testRows())
    if (testIn(row) === null) db.runSync('INSERT INTO aside (body) VALUES (?)', row.body);
  db.runSync('DELETE FROM tests');
  for (const t of tests) putTest(db, t);
}

function apply(tests: readonly Test[], { all, put = [], drop }: Change): readonly Test[] {
  if (all) return all;
  if (put.length === 0 && drop === undefined) return tests;
  const changed = new Map(put.map((t) => [t.id, t]));
  const known = new Set(tests.map((t) => t.id));
  return [
    ...tests.filter((t) => t.id !== drop).map((t) => changed.get(t.id) ?? t),
    ...put.filter((t) => !known.has(t.id)),
  ];
}

/** Saves first and shows afterwards, all of it or none. After `full` nothing has changed anywhere. */
export function save(change: Change): Outcome {
  if (state.phase !== 'ready') return 'full';
  const { all, put = [], drop, settings, memory, copiedOn } = change;
  if (!isDemo) {
    try {
      const db = database();
      db.withTransactionSync(() => {
        if (all) replaceAll(db, all);
        for (const t of put) putTest(db, t);
        if (drop !== undefined) db.runSync('DELETE FROM tests WHERE id = ?', drop);
        if (settings) putExtra(db, 'settings', JSON.stringify(settings));
        if (memory) putExtra(db, 'nudges', JSON.stringify(memory));
        if (copiedOn) putExtra(db, 'copied', copiedOn);
        if (!noted) putExtra(db, 'format', String(FORMAT));
      });
      noted = true;
    } catch {
      return 'full';
    }
  }
  publish({
    ...state,
    tests: apply(state.tests, change),
    settings: settings ?? state.settings,
    settingsLost: settings ? false : state.settingsLost,
    memory: memory ?? state.memory,
    copiedOn: copiedOn ?? state.copiedOn,
  });
  return 'saved';
}

/** The front page has no bad news on it. Only then may the system ask for a rating there. */
export const isCalm = (): boolean =>
  state.phase === 'ready' && state.damaged === 0 && !state.settingsLost;

/** The tests that cannot be read, exactly as they were found, for somebody to look at. */
export function damagedText(): string | null {
  try {
    const found = testRows().filter((r) => testIn(r) === null);
    const bodies = [...asideBodies(), ...found.map((r) => r.body)];
    return bodies.length === 0
      ? null
      : JSON.stringify({ app: 'cutweigh', kind: 'damaged', tests: bodies }, null, 1);
  } catch {
    return null;
  }
}
