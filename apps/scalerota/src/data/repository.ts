import * as SQLite from 'expo-sqlite';
import {
  makeAnimal, makeEvent, type Animal, type Backup, type CareKind, type CareLogEvent, type FeedOutcome, type Sex, type ShedKind,
} from '../domain/roster';

type AnimalRow = {
  id: string; name: string; species: string; morph: string; sex: Sex; since_date: string | null;
  enclosure: string; feed_interval_days: number | null; notes: string;
};
type EventRow = {
  id: string; animal_id: string; date: string; kind: string; logged_at: number; note: string;
  item: string | null; count: number | null; outcome: string | null; shed: string | null;
  grams: number | null; length_mm: number | null; care: string | null;
};
type EventColumns = [string, string, string, string, number, string, string | null, number | null, string | null, string | null, number | null, number | null, string | null];

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('scalerota.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS animals (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      species TEXT NOT NULL DEFAULT '',
      morph TEXT NOT NULL DEFAULT '',
      sex TEXT NOT NULL DEFAULT 'unknown',
      since_date TEXT,
      enclosure TEXT NOT NULL DEFAULT '',
      feed_interval_days INTEGER,
      notes TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY NOT NULL,
      animal_id TEXT NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      kind TEXT NOT NULL,
      logged_at INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      item TEXT,
      count INTEGER,
      outcome TEXT,
      shed TEXT,
      grams INTEGER,
      length_mm INTEGER,
      care TEXT,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS events_by_animal ON events(animal_id, date, logged_at);
    CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    PRAGMA user_version = 1;
  `);
  return db;
}

function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

const toAnimal = (r: AnimalRow): Animal => makeAnimal({
  id: r.id, name: r.name, species: r.species, morph: r.morph, sex: r.sex, sinceDate: r.since_date,
  enclosure: r.enclosure, feedIntervalDays: r.feed_interval_days, notes: r.notes,
});

function toEvent(r: EventRow): CareLogEvent {
  const base = { id: r.id, animalId: r.animal_id, date: r.date, loggedAt: r.logged_at, note: r.note };
  switch (r.kind) {
    case 'feed': return makeEvent({ ...base, kind: 'feed', item: r.item ?? '', count: r.count ?? 1, outcome: (r.outcome ?? '') as FeedOutcome });
    case 'shed': return makeEvent({ ...base, kind: 'shed', shed: (r.shed ?? '') as ShedKind });
    case 'weight': return makeEvent({ ...base, kind: 'weight', grams: r.grams ?? 0, lengthMm: r.length_mm });
    case 'care': return makeEvent({ ...base, kind: 'care', care: (r.care ?? '') as CareKind });
    case 'note': return makeEvent({ ...base, kind: 'note' });
    default: throw new RangeError(`Unknown entry type in database: ${r.kind}`);
  }
}

function eventColumns(e: CareLogEvent): EventColumns {
  return [
    e.id, e.animalId, e.date, e.kind, e.loggedAt, e.note,
    e.kind === 'feed' ? e.item : null,
    e.kind === 'feed' ? e.count : null,
    e.kind === 'feed' ? e.outcome : null,
    e.kind === 'shed' ? e.shed : null,
    e.kind === 'weight' ? e.grams : null,
    e.kind === 'weight' ? e.lengthMm : null,
    e.kind === 'care' ? e.care : null,
  ];
}

const EVENT_INSERT = `INSERT INTO events (id, animal_id, date, kind, logged_at, note, item, count, outcome, shed, grams, length_mm, care, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

export async function listAnimals(): Promise<Animal[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<AnimalRow>(
    'SELECT id, name, species, morph, sex, since_date, enclosure, feed_interval_days, notes FROM animals ORDER BY position ASC, created_at ASC',
  );
  return rows.map(toAnimal);
}

export async function listEvents(): Promise<CareLogEvent[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<EventRow>(
    `SELECT id, animal_id, date, kind, logged_at, note, item, count, outcome, shed, grams, length_mm, care
     FROM events ORDER BY date DESC, logged_at DESC`,
  );
  return rows.map(toEvent);
}

export async function saveAnimal(animal: Animal): Promise<void> {
  const a = makeAnimal(animal);
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const pos = await txn.getFirstAsync<{ n: number }>('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM animals');
    await txn.runAsync(
      `INSERT INTO animals (id, name, species, morph, sex, since_date, enclosure, feed_interval_days, notes, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, species=excluded.species, morph=excluded.morph, sex=excluded.sex,
         since_date=excluded.since_date, enclosure=excluded.enclosure, feed_interval_days=excluded.feed_interval_days,
         notes=excluded.notes, updated_at=excluded.updated_at`,
      [a.id, a.name, a.species, a.morph, a.sex, a.sinceDate, a.enclosure, a.feedIntervalDays, a.notes, pos?.n ?? 0, now, now],
    );
  });
}

/** Deletes an animal and, via cascade, its care log. Callers must confirm with the user first. */
export async function deleteAnimal(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM animals WHERE id = ?', [id]);
}

export async function saveEvent(event: CareLogEvent): Promise<void> {
  const e = makeEvent(event);
  const db = await getDB();
  await db.runAsync(
    `${EVENT_INSERT}
     ON CONFLICT(id) DO UPDATE SET date=excluded.date, kind=excluded.kind, note=excluded.note, item=excluded.item,
       count=excluded.count, outcome=excluded.outcome, shed=excluded.shed, grams=excluded.grams,
       length_mm=excluded.length_mm, care=excluded.care, updated_at=excluded.updated_at`,
    [...eventColumns(e), new Date().toISOString()],
  );
}

/** Used by confirmed deletes and by the quick-log undo snackbar. */
export async function deleteEvent(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM events WHERE id = ?', [id]);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM events');
    await txn.runAsync('DELETE FROM animals');
    let position = 0;
    for (const a of backup.animals) {
      await txn.runAsync(
        `INSERT INTO animals (id, name, species, morph, sex, since_date, enclosure, feed_interval_days, notes, position, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [a.id, a.name, a.species, a.morph, a.sex, a.sinceDate, a.enclosure, a.feedIntervalDays, a.notes, position++, now, now],
      );
    }
    for (const e of backup.events) {
      await txn.runAsync(EVENT_INSERT, [...eventColumns(e), now]);
    }
  });
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync(
    'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [key, value],
  );
}

/** Removes every animal and log entry. Callers must confirm with the user first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM events');
    await txn.runAsync('DELETE FROM animals');
  });
}
