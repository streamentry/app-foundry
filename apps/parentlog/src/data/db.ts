import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    other_parent_label TEXT NOT NULL, children TEXT NOT NULL, grace_minutes INTEGER NOT NULL,
    other_share_bps INTEGER, currency TEXT NOT NULL, setup_done INTEGER NOT NULL, next_seq INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY NOT NULL,
    seq INTEGER NOT NULL UNIQUE,
    kind TEXT NOT NULL CHECK (kind IN ('handover','incident','expense','note')),
    created_at TEXT NOT NULL, occurred_at TEXT NOT NULL, utc_offset_min INTEGER NOT NULL,
    body TEXT NOT NULL,
    withdrawn_at TEXT, withdrawn_reason TEXT
  );
  CREATE INDEX IF NOT EXISTS entries_by_time ON entries(occurred_at);
  CREATE TABLE IF NOT EXISTS revisions (
    entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE RESTRICT,
    n INTEGER NOT NULL, at TEXT NOT NULL, changes TEXT NOT NULL,
    PRIMARY KEY (entry_id, n)
  );
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('parentlog.db');
  await db.execAsync(SCHEMA);
  return db;
}

export function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

/** Closes the cached handle so the next call reopens the database. Used after a reset. */
export function forgetDB(): void {
  databasePromise = null;
}

export type Txn = Parameters<Parameters<SQLite.SQLiteDatabase['withExclusiveTransactionAsync']>[0]>[0];
