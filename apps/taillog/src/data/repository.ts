import * as SQLite from 'expo-sqlite';
import {
  makeAircraft, makeItem, makeLogEntry, makeTachReading,
  type Aircraft, type Backup, type LogEntry, type LogResult, type MaintItem, type TachKind, type TachReading,
} from '../domain';

type AircraftRow = {
  id: string; tail: string; make_model: string; serial: string; engine_note: string; tach_tenths: number; tach_date: string;
  lead_tenths: number; lead_days: number;
};
type ItemRow = {
  id: string; aircraft_id: string; name: string; interval_tenths: number | null; interval_months: number | null;
  end_of_month: number; last_done_date: string | null; last_done_tenths: number | null; starter: number; notes: string;
};
type EntryRow = {
  id: string; aircraft_id: string; date: string; tach_tenths: number; description: string; performed_by: string;
  cert_number: string; notes: string;
};
type LinkRow = { entry_id: string; item_id: string };
type ReadingRow = { id: string; aircraft_id: string; date: string; tenths: number; kind: TachKind };

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('taillog.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS aircraft (
      id TEXT PRIMARY KEY NOT NULL,
      tail TEXT NOT NULL UNIQUE,
      make_model TEXT NOT NULL DEFAULT '',
      serial TEXT NOT NULL DEFAULT '',
      engine_note TEXT NOT NULL DEFAULT '',
      tach_tenths INTEGER NOT NULL CHECK (tach_tenths >= 0),
      tach_date TEXT NOT NULL,
      lead_tenths INTEGER NOT NULL,
      lead_days INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY NOT NULL,
      aircraft_id TEXT NOT NULL REFERENCES aircraft(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      interval_tenths INTEGER,
      interval_months INTEGER,
      end_of_month INTEGER NOT NULL DEFAULT 0,
      last_done_date TEXT,
      last_done_tenths INTEGER,
      starter INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS items_by_aircraft ON items(aircraft_id);
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY NOT NULL,
      aircraft_id TEXT NOT NULL REFERENCES aircraft(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      tach_tenths INTEGER NOT NULL,
      description TEXT NOT NULL,
      performed_by TEXT NOT NULL DEFAULT '',
      cert_number TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS entries_by_aircraft ON entries(aircraft_id, date);
    CREATE TABLE IF NOT EXISTS entry_items (
      entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
      item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      PRIMARY KEY (entry_id, item_id)
    );
    CREATE TABLE IF NOT EXISTS tach_readings (
      id TEXT PRIMARY KEY NOT NULL,
      aircraft_id TEXT NOT NULL REFERENCES aircraft(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      tenths INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('reading', 'correction')),
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS readings_by_aircraft ON tach_readings(aircraft_id, date);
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

type Txn = Pick<SQLite.SQLiteDatabase, 'runAsync'>;

const toAircraft = (r: AircraftRow): Aircraft => makeAircraft({
  id: r.id, tail: r.tail, makeModel: r.make_model, serial: r.serial, engineNote: r.engine_note,
  tachTenths: r.tach_tenths, tachDate: r.tach_date, leadTenths: r.lead_tenths, leadDays: r.lead_days,
});

const toItem = (r: ItemRow): MaintItem => makeItem({
  id: r.id, aircraftId: r.aircraft_id, name: r.name, intervalTenths: r.interval_tenths, intervalMonths: r.interval_months,
  endOfMonth: r.end_of_month === 1, lastDoneDate: r.last_done_date, lastDoneTenths: r.last_done_tenths,
  starter: r.starter === 1, notes: r.notes,
});

const toReading = (r: ReadingRow): TachReading => makeTachReading({
  id: r.id, aircraftId: r.aircraft_id, date: r.date, tenths: r.tenths, kind: r.kind,
});

// ───────────────────────── Writes (one statement per record, shared by every transaction) ─────────────────────────

async function putAircraft(txn: Txn, a: Aircraft, now: string): Promise<void> {
  await txn.runAsync(
    `INSERT INTO aircraft (id, tail, make_model, serial, engine_note, tach_tenths, tach_date, lead_tenths, lead_days, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET tail=excluded.tail, make_model=excluded.make_model, serial=excluded.serial,
       engine_note=excluded.engine_note, tach_tenths=excluded.tach_tenths, tach_date=excluded.tach_date,
       lead_tenths=excluded.lead_tenths, lead_days=excluded.lead_days, updated_at=excluded.updated_at`,
    [a.id, a.tail, a.makeModel, a.serial, a.engineNote, a.tachTenths, a.tachDate, a.leadTenths, a.leadDays, now, now],
  );
}

async function putItem(txn: Txn, i: MaintItem, now: string): Promise<void> {
  await txn.runAsync(
    `INSERT INTO items (id, aircraft_id, name, interval_tenths, interval_months, end_of_month, last_done_date, last_done_tenths, starter, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, interval_tenths=excluded.interval_tenths,
       interval_months=excluded.interval_months, end_of_month=excluded.end_of_month, last_done_date=excluded.last_done_date,
       last_done_tenths=excluded.last_done_tenths, starter=excluded.starter, notes=excluded.notes, updated_at=excluded.updated_at`,
    [i.id, i.aircraftId, i.name, i.intervalTenths, i.intervalMonths, i.endOfMonth ? 1 : 0, i.lastDoneDate, i.lastDoneTenths,
      i.starter ? 1 : 0, i.notes, now, now],
  );
}

async function putEntry(txn: Txn, e: LogEntry, now: string): Promise<void> {
  await txn.runAsync(
    `INSERT INTO entries (id, aircraft_id, date, tach_tenths, description, performed_by, cert_number, notes, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [e.id, e.aircraftId, e.date, e.tachTenths, e.description, e.performedBy, e.certNumber, e.notes, now],
  );
  for (const itemId of e.itemIds) await txn.runAsync('INSERT INTO entry_items (entry_id, item_id) VALUES (?, ?)', [e.id, itemId]);
}

async function putReading(txn: Txn, r: TachReading, now: string): Promise<void> {
  await txn.runAsync(
    'INSERT INTO tach_readings (id, aircraft_id, date, tenths, kind, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [r.id, r.aircraftId, r.date, r.tenths, r.kind, now],
  );
}

// ───────────────────────── Reads ─────────────────────────

export async function listAircraft(): Promise<Aircraft[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<AircraftRow>(
    'SELECT id, tail, make_model, serial, engine_note, tach_tenths, tach_date, lead_tenths, lead_days FROM aircraft ORDER BY created_at ASC',
  );
  return rows.map(toAircraft);
}

export async function listItems(): Promise<MaintItem[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ItemRow>(
    `SELECT id, aircraft_id, name, interval_tenths, interval_months, end_of_month, last_done_date, last_done_tenths, starter, notes
     FROM items ORDER BY created_at ASC, name ASC`,
  );
  return rows.map(toItem);
}

export async function listEntries(): Promise<LogEntry[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<EntryRow>(
    'SELECT id, aircraft_id, date, tach_tenths, description, performed_by, cert_number, notes FROM entries ORDER BY date DESC, tach_tenths DESC',
  );
  const links = await db.getAllAsync<LinkRow>('SELECT entry_id, item_id FROM entry_items');
  const byEntry = new Map<string, string[]>();
  for (const l of links) byEntry.set(l.entry_id, [...(byEntry.get(l.entry_id) ?? []), l.item_id]);
  return rows.map((r) => makeLogEntry({
    id: r.id, aircraftId: r.aircraft_id, date: r.date, tachTenths: r.tach_tenths, description: r.description,
    performedBy: r.performed_by, certNumber: r.cert_number, itemIds: byEntry.get(r.id) ?? [], notes: r.notes,
  }));
}

export async function listReadings(): Promise<TachReading[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ReadingRow>('SELECT id, aircraft_id, date, tenths, kind FROM tach_readings ORDER BY date DESC, created_at DESC');
  return rows.map(toReading);
}

// ───────────────────────── Transactions ─────────────────────────

/** Adds an aircraft with its chosen starter items and the first tach reading in one transaction. */
export async function createAircraft(aircraft: Aircraft, items: readonly MaintItem[], first: TachReading): Promise<void> {
  const a = makeAircraft(aircraft);
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await putAircraft(txn, a, now);
    for (const i of items) await putItem(txn, makeItem(i), now);
    await putReading(txn, makeTachReading(first), now);
  });
}

/** Edits an aircraft's descriptive fields and warning thresholds. */
export async function saveAircraft(aircraft: Aircraft): Promise<void> {
  const db = await getDB();
  await putAircraft(db, makeAircraft(aircraft), new Date().toISOString());
}

/** Callers must confirm with the user first. Removes the aircraft's items, entries and tach readings too. */
export async function deleteAircraft(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM aircraft WHERE id = ?', [id]);
}

export async function saveItem(item: MaintItem): Promise<void> {
  const db = await getDB();
  await putItem(db, makeItem(item), new Date().toISOString());
}

/** Callers must confirm with the user first. Log entries keep their text; only the link to this item is removed. */
export async function deleteItem(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM items WHERE id = ?', [id]);
}

/** Stores a tach reading and the aircraft's new current figure together. */
export async function saveTach(aircraft: Aircraft, reading: TachReading): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await putAircraft(txn, makeAircraft(aircraft), now);
    await putReading(txn, makeTachReading(reading), now);
  });
}

/** Stores a maintenance entry, the items it satisfied and any tach raise in one transaction. */
export async function saveLog(result: LogResult, satisfied: readonly MaintItem[]): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await putEntry(txn, makeLogEntry(result.entry), now);
    for (const i of satisfied) await putItem(txn, makeItem(i), now);
    if (result.tach) {
      await putAircraft(txn, result.tach.aircraft, now);
      await putReading(txn, result.tach.reading, now);
    }
  });
}

/** Callers must confirm with the user first. Items keep the last-done values they were given. */
export async function deleteEntry(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM entries WHERE id = ?', [id]);
}

async function clearAll(txn: Txn): Promise<void> {
  await txn.runAsync('DELETE FROM entry_items');
  await txn.runAsync('DELETE FROM entries');
  await txn.runAsync('DELETE FROM tach_readings');
  await txn.runAsync('DELETE FROM items');
  await txn.runAsync('DELETE FROM aircraft');
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearAll(txn);
    for (const a of backup.aircraft) await putAircraft(txn, a, now);
    for (const i of backup.items) await putItem(txn, i, now);
    for (const e of backup.entries) await putEntry(txn, e, now);
    for (const r of backup.readings) await putReading(txn, r, now);
  });
}

/** Removes every aircraft, item, entry and reading. Callers must confirm with the user first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(clearAll);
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
