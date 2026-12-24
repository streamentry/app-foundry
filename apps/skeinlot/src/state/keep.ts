import { useSyncExternalStore } from 'react';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { checkStash } from '../domain/check.ts';
import { dayOf, isDay, type Day } from '../domain/days.ts';
import { NO_MEMORY, readMemory, type NudgeMemory } from '../domain/nudgeMemory.ts';
import { hasSample, sampleStash } from '../domain/sample.ts';
import { DEFAULT_SETTINGS, readSettings, type Settings } from '../domain/settings.ts';
import { EMPTY_STASH, type Stash } from '../domain/types.ts';

/**
 * Where the stash is kept. Every change writes the whole stash as a new row and drops all but the last few, in one
 * transaction. The newest row is the stash; the ones before it are there for the day the newest cannot be read.
 */
const KEPT_VERSIONS = 5;
const FORMAT = 1;
/** Stays below the size a backup may have, so that what can be kept can also be restored. */
const MOST_LETTERS = 2_500_000;

export type Trouble = 'damaged' | 'newer' | 'storage';
export type Kept = {
  readonly phase: 'opening' | 'ready' | 'stuck';
  readonly trouble: Trouble | null;
  readonly stash: Stash;
  /** Made-up yarn is on the shelf. Read from the rows themselves, so it cannot be out of step with them. */
  readonly sample: boolean;
  readonly settings: Settings;
  readonly settingsLost: boolean;
  readonly memory: NudgeMemory;
  /** An older version that can be read, while the newest cannot. */
  readonly earlier: {
    readonly id: number;
    readonly yarns: number;
    readonly projects: number;
  } | null;
  /** A damaged version was put aside and is still on the phone. */
  readonly spoiled: boolean;
  /** Day of the last backup that was handed over or opened. */
  readonly copiedOn: Day | null;
};
export type Change = {
  readonly stash?: Stash;
  readonly settings?: Settings;
  readonly memory?: NudgeMemory;
  readonly copiedOn?: Day;
};
export type Saved = 'saved' | 'full' | 'too-much';

type Row = { id: number; body: string; spoiled: number };
type Read = { ok: true; stash: Stash } | { ok: false; trouble: 'damaged' | 'newer' };

/** Builds for store pictures: made-up yarn, and nothing is read, written or scheduled. */
export const isDemo = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

const START: Kept = {
  phase: 'opening',
  trouble: null,
  stash: EMPTY_STASH,
  sample: false,
  settings: DEFAULT_SETTINGS,
  settingsLost: false,
  memory: NO_MEMORY,
  earlier: null,
  spoiled: false,
  copiedOn: null,
};
let kept: Kept = START;
let file: SQLiteDatabase | null = null;

const watchers = new Set<() => void>();
function show(next: Partial<Kept>): void {
  kept = { ...kept, ...next, ...(next.stash ? { sample: hasSample(next.stash) } : {}) };
  watchers.forEach((tell) => tell());
}
export const current = (): Kept => kept;
export const useKept = (): Kept =>
  useSyncExternalStore((tell) => {
    watchers.add(tell);
    return () => watchers.delete(tell);
  }, current);

function database(): SQLiteDatabase {
  if (file) return file;
  const opened = openDatabaseSync('skeinlot.db');
  opened.execSync(
    `CREATE TABLE IF NOT EXISTS versions (id INTEGER PRIMARY KEY AUTOINCREMENT, body TEXT NOT NULL, spoiled INTEGER NOT NULL DEFAULT 0);
     CREATE TABLE IF NOT EXISTS extras (name TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);`,
  );
  file = opened;
  return opened;
}

function readVersion(body: string): Read {
  let v: unknown;
  try {
    v = JSON.parse(body);
  } catch {
    return { ok: false, trouble: 'damaged' };
  }
  const doc = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
  if (typeof doc.format === 'number' && doc.format > FORMAT) return { ok: false, trouble: 'newer' };
  const checked = doc.format === FORMAT ? checkStash(doc.stash) : null;
  return checked?.ok ? { ok: true, stash: checked.stash } : { ok: false, trouble: 'damaged' };
}

const versions = (): Row[] =>
  database().getAllSync<Row>('SELECT id, body, spoiled FROM versions ORDER BY id DESC');

function newestReadable(rows: readonly Row[]): Kept['earlier'] {
  for (const { id, body } of rows) {
    const read = readVersion(body);
    if (read.ok)
      return { id, yarns: read.stash.yarns.length, projects: read.stash.projects.length };
  }
  return null;
}

function readExtras(): Pick<Kept, 'settings' | 'settingsLost' | 'memory' | 'copiedOn'> {
  const rows = database().getAllSync<{ name: string; body: string }>(
    'SELECT name, body FROM extras',
  );
  const body = (name: string): string | null => rows.find((r) => r.name === name)?.body ?? null;
  const raw = body('settings');
  const copied = body('copied')?.replaceAll('"', '');
  let settings: Settings | null = raw === null ? DEFAULT_SETTINGS : null;
  if (raw !== null) {
    try {
      settings = readSettings(JSON.parse(raw));
    } catch {
      settings = null;
    }
  }
  return {
    settings: settings ?? DEFAULT_SETTINGS,
    settingsLost: settings === null,
    memory: readMemory(body('nudges')),
    copiedOn: isDay(copied) ? copied : null,
  };
}

/** Reads everything and writes nothing. A stash that cannot be read stops the app instead of being replaced. */
export function open(): void {
  if (isDemo) {
    show({ phase: 'ready', stash: sampleStash(dayOf(new Date())) });
    return;
  }
  try {
    const rows = versions();
    const live = rows.filter((r) => r.spoiled === 0);
    const spoiled = live.length < rows.length;
    const newest = live[0];
    const extras = readExtras();
    const read: Read = newest ? readVersion(newest.body) : { ok: true, stash: EMPTY_STASH };
    if (read.ok) {
      show({
        phase: 'ready',
        trouble: null,
        earlier: null,
        spoiled,
        stash: read.stash,
        ...extras,
      });
      return;
    }
    const earlier = read.trouble === 'damaged' ? newestReadable(live.slice(1)) : null;
    show({ phase: 'stuck', trouble: read.trouble, earlier, spoiled, ...extras });
  } catch {
    show({ phase: 'stuck', trouble: 'storage', earlier: null });
  }
}

/** Writes first and shows afterwards. Anything but `saved` means that nothing changed, on the phone or on screen. */
export function save(change: Change): Saved {
  if (kept.phase !== 'ready') return 'full';
  const { stash } = change;
  const body = stash ? JSON.stringify({ format: FORMAT, stash }) : null;
  // Never write what could not be read back.
  if (body !== null && (body.length > MOST_LETTERS || !checkStash(stash).ok)) return 'too-much';
  if (!isDemo) {
    try {
      const db = database();
      db.withTransactionSync(() => {
        if (body !== null) {
          db.runSync('INSERT INTO versions (body) VALUES (?)', body);
          db.runSync(
            'DELETE FROM versions WHERE spoiled = 0 AND id NOT IN (SELECT id FROM versions WHERE spoiled = 0 ORDER BY id DESC LIMIT ?)',
            KEPT_VERSIONS,
          );
        }
        if (change.settings) keepExtra(db, 'settings', change.settings);
        if (change.memory) keepExtra(db, 'nudges', change.memory);
        if (change.copiedOn) keepExtra(db, 'copied', change.copiedOn);
      });
    } catch {
      return 'full';
    }
  }
  show({ ...change, ...(change.settings ? { settingsLost: false } : {}) });
  return 'saved';
}

function keepExtra(db: SQLiteDatabase, name: string, value: unknown): void {
  db.runSync(
    'INSERT OR REPLACE INTO extras (name, body) VALUES (?, ?)',
    name,
    JSON.stringify(value),
  );
}

/** Puts damaged versions aside, marked and untouched, and opens what is left: an older version, or an empty shelf. */
function putAside(which: (id: number) => boolean): boolean {
  if (kept.phase !== 'stuck' || kept.trouble !== 'damaged') return false;
  try {
    const db = database();
    const ids = versions()
      .filter((r) => r.spoiled === 0 && which(r.id))
      .map((r) => r.id);
    db.withTransactionSync(() => {
      for (const id of ids) db.runSync('UPDATE versions SET spoiled = 1 WHERE id = ?', id);
    });
  } catch {
    return false;
  }
  open();
  return current().phase === 'ready';
}
export function openEarlier(): boolean {
  const { earlier } = kept;
  return earlier !== null && putAside((id) => id > earlier.id);
}
export const startFresh = (): boolean => putAside(() => true);

/** The versions that could not be read, word for word, for somebody to look at. Null when there is nothing to give. */
export function damagedText(): string | null {
  try {
    const rows = versions().filter(
      (r) => r.spoiled === 1 || (kept.phase === 'stuck' && !readVersion(r.body).ok),
    );
    if (rows.length === 0) return null;
    return JSON.stringify({ app: 'skeinlot', kind: 'damaged', versions: rows.map((r) => r.body) });
  } catch {
    return null;
  }
}
