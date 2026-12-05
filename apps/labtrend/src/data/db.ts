import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    span TEXT NOT NULL CHECK (span IN ('3m','1y','all')), setup_done INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS persons (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL DEFAULT '', position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tests (
    id TEXT PRIMARY KEY NOT NULL, person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE RESTRICT,
    name TEXT NOT NULL, unit TEXT NOT NULL DEFAULT '', low INTEGER, high INTEGER,
    decimals INTEGER NOT NULL CHECK (decimals BETWEEN 0 AND 3), position INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tests_by_person ON tests(person_id, position);
  CREATE TABLE IF NOT EXISTS results (
    id TEXT PRIMARY KEY NOT NULL, test_id TEXT NOT NULL REFERENCES tests(id) ON DELETE RESTRICT,
    date TEXT NOT NULL, mantissa INTEGER NOT NULL CHECK (mantissa >= 0), unit TEXT NOT NULL DEFAULT '',
    lab TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS results_by_test ON results(test_id, date);
  CREATE TABLE IF NOT EXISTS medications (
    id TEXT PRIMARY KEY NOT NULL, person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE RESTRICT,
    name TEXT NOT NULL, dose_unit TEXT NOT NULL, schedule TEXT NOT NULL DEFAULT '', end_date TEXT, position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS med_doses (
    id TEXT PRIMARY KEY NOT NULL, medication_id TEXT NOT NULL REFERENCES medications(id) ON DELETE RESTRICT,
    date TEXT NOT NULL, mantissa INTEGER NOT NULL CHECK (mantissa > 0), decimals INTEGER NOT NULL CHECK (decimals BETWEEN 0 AND 3)
  );
  CREATE INDEX IF NOT EXISTS doses_by_med ON med_doses(medication_id, date);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('labtrend.db');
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
