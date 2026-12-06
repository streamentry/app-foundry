import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    near_days INTEGER NOT NULL, home_currency TEXT NOT NULL, threshold_minor INTEGER, setup_done INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS rules (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, limit_days INTEGER NOT NULL CHECK (limit_days > 0),
    window_type TEXT NOT NULL CHECK (window_type IN ('ROLLING','CALENDAR_YEAR','FIXED')),
    window_days INTEGER, window_start TEXT, window_end TEXT,
    travel_mode TEXT NOT NULL CHECK (travel_mode IN ('BOTH','ARRIVAL','DEPARTURE','NEITHER')),
    position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS rule_places (
    rule_id TEXT NOT NULL REFERENCES rules(id) ON DELETE CASCADE, place TEXT NOT NULL, PRIMARY KEY (rule_id, place)
  );
  CREATE TABLE IF NOT EXISTS trips (
    id TEXT PRIMARY KEY NOT NULL, place TEXT NOT NULL, entry TEXT NOT NULL, exit TEXT,
    note TEXT NOT NULL DEFAULT '', planned INTEGER NOT NULL CHECK (planned IN (0, 1))
  );
  CREATE INDEX IF NOT EXISTS trips_by_entry ON trips(entry);
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY NOT NULL, label TEXT NOT NULL, currency TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY NOT NULL, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
    date TEXT NOT NULL, balance_minor INTEGER NOT NULL CHECK (balance_minor >= 0), UNIQUE (account_id, date)
  );
  CREATE TABLE IF NOT EXISTS rates (
    year INTEGER NOT NULL, currency TEXT NOT NULL, rate_micros INTEGER NOT NULL CHECK (rate_micros > 0), PRIMARY KEY (year, currency)
  );
  PRAGMA user_version = 1;
`;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('borderbook.db');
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
