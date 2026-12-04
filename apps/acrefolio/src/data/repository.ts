import * as SQLite from 'expo-sqlite';
import {
  makeEntry, makeSystem, type Backup, type PropertySystem, type ServiceEntry, type SystemKind, type WorkKind,
} from '../domain/property';

type SystemRow = { id: string; name: string; kind: SystemKind; interval_months: number | null; due_override: string | null; notes: string };
type EntryRow = { id: string; system_id: string; date: string; work: WorkKind; contractor: string; cost_minor: number | null; note: string };

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('acrefolio.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS systems (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      interval_months INTEGER,
      due_override TEXT,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY NOT NULL,
      system_id TEXT NOT NULL REFERENCES systems(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      work TEXT NOT NULL,
      contractor TEXT NOT NULL DEFAULT '',
      cost_minor INTEGER,
      note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS entries_by_system ON entries(system_id, date);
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

const toSystem = (r: SystemRow): PropertySystem => makeSystem({
  id: r.id, name: r.name, kind: r.kind, intervalMonths: r.interval_months, dueOverride: r.due_override, notes: r.notes,
});

const toEntry = (r: EntryRow): ServiceEntry => makeEntry({
  id: r.id, systemId: r.system_id, date: r.date, work: r.work, contractor: r.contractor, costMinor: r.cost_minor, note: r.note,
});

export async function listSystems(): Promise<PropertySystem[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<SystemRow>('SELECT id, name, kind, interval_months, due_override, notes FROM systems ORDER BY created_at ASC');
  return rows.map(toSystem);
}

export async function listEntries(systemId?: string): Promise<ServiceEntry[]> {
  const db = await getDB();
  const sql = 'SELECT id, system_id, date, work, contractor, cost_minor, note FROM entries';
  const rows = systemId
    ? await db.getAllAsync<EntryRow>(`${sql} WHERE system_id = ? ORDER BY date DESC`, [systemId])
    : await db.getAllAsync<EntryRow>(`${sql} ORDER BY date DESC`);
  return rows.map(toEntry);
}

export async function countSystems(): Promise<number> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM systems');
  return row?.n ?? 0;
}

export async function saveSystem(system: PropertySystem): Promise<void> {
  const s = makeSystem(system);
  const db = await getDB();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO systems (id, name, kind, interval_months, due_override, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, kind=excluded.kind, interval_months=excluded.interval_months,
       due_override=excluded.due_override, notes=excluded.notes, updated_at=excluded.updated_at`,
    [s.id, s.name, s.kind, s.intervalMonths, s.dueOverride, s.notes, now, now],
  );
}

/** Deletes a system and, via cascade, its service history. Callers must confirm with the user first. */
export async function deleteSystem(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM systems WHERE id = ?', [id]);
}

export async function saveEntry(entry: ServiceEntry): Promise<void> {
  const e = makeEntry(entry);
  const db = await getDB();
  await db.runAsync(
    `INSERT INTO entries (id, system_id, date, work, contractor, cost_minor, note, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET date=excluded.date, work=excluded.work, contractor=excluded.contractor,
       cost_minor=excluded.cost_minor, note=excluded.note, updated_at=excluded.updated_at`,
    [e.id, e.systemId, e.date, e.work, e.contractor, e.costMinor, e.note, new Date().toISOString()],
  );
}

export async function deleteEntry(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM entries WHERE id = ?', [id]);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM entries');
    await txn.runAsync('DELETE FROM systems');
    for (const s of backup.systems) {
      await txn.runAsync(
        'INSERT INTO systems (id, name, kind, interval_months, due_override, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [s.id, s.name, s.kind, s.intervalMonths, s.dueOverride, s.notes, now, now],
      );
    }
    for (const e of backup.entries) {
      await txn.runAsync(
        'INSERT INTO entries (id, system_id, date, work, contractor, cost_minor, note, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [e.id, e.systemId, e.date, e.work, e.contractor, e.costMinor, e.note, now],
      );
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

/** Removes every system and service entry. Callers must confirm with the user first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM entries');
    await txn.runAsync('DELETE FROM systems');
  });
}
