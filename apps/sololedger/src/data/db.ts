import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    business_name TEXT NOT NULL, currency TEXT NOT NULL, fiscal_start INTEGER NOT NULL CHECK (fiscal_start BETWEEN 1 AND 12),
    setup_done INTEGER NOT NULL, next_entry INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS rates (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, bps INTEGER NOT NULL CHECK (bps BETWEEN 0 AND 10000), position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY NOT NULL,
    number INTEGER NOT NULL UNIQUE,
    date TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('income','expense')),
    description TEXT NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
    tax_bps INTEGER NOT NULL CHECK (tax_bps BETWEEN 0 AND 10000),
    tax_mode TEXT NOT NULL CHECK (tax_mode IN ('includes','excludes')),
    method TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('active','void')),
    void_on TEXT, void_reason TEXT,
    adjusts_id TEXT REFERENCES entries(id) ON DELETE RESTRICT
  );
  CREATE INDEX IF NOT EXISTS entries_by_date ON entries(date, number);
  CREATE TABLE IF NOT EXISTS quarter_events (
    id TEXT PRIMARY KEY NOT NULL, quarter_start TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('closed','reopened')),
    on_date TEXT NOT NULL, reason TEXT NOT NULL DEFAULT ''
  );
  PRAGMA user_version = 1;
`;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('sololedger.db');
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
