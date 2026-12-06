import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    currency TEXT NOT NULL, setup_done INTEGER NOT NULL, next_session INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS labels (
    id TEXT PRIMARY KEY NOT NULL, code TEXT NOT NULL UNIQUE COLLATE NOCASE, timed INTEGER NOT NULL CHECK (timed IN (0, 1)), position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY NOT NULL,
    number INTEGER NOT NULL UNIQUE,
    client_code TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('running','paused','finished','logged')),
    tie_picks TEXT NOT NULL DEFAULT '[]',
    amended_from_id TEXT REFERENCES sessions(id),
    amend_reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_by_date ON sessions(date);
  CREATE INDEX IF NOT EXISTS sessions_by_status ON sessions(status);
  CREATE TABLE IF NOT EXISTS segments (
    id TEXT PRIMARY KEY NOT NULL, session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE, position INTEGER NOT NULL,
    code TEXT NOT NULL, timed INTEGER NOT NULL CHECK (timed IN (0, 1)), started_at TEXT NOT NULL, stopped_at TEXT,
    minutes INTEGER NOT NULL CHECK (minutes >= 0), overrun INTEGER NOT NULL CHECK (overrun IN (0, 1))
  );
  CREATE INDEX IF NOT EXISTS segments_by_session ON segments(session_id, position);
  CREATE TABLE IF NOT EXISTS claims (
    id TEXT PRIMARY KEY NOT NULL, date_of_service TEXT NOT NULL, client_code TEXT NOT NULL, payer TEXT NOT NULL,
    amount_minor INTEGER NOT NULL CHECK (amount_minor > 0), submitted_on TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('submitted','paid','denied','appealed','upheld','writtenOff')),
    denial_reason TEXT NOT NULL DEFAULT '', appeal_by TEXT, write_off_reason TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS claims_by_status ON claims(status);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('unitminute.db');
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
