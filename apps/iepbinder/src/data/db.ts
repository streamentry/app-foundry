import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1), currency TEXT NOT NULL, setup_done INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS children (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS meetings (
    id TEXT PRIMARY KEY NOT NULL, child_id TEXT NOT NULL REFERENCES children(id) ON DELETE RESTRICT,
    date TEXT NOT NULL, type TEXT NOT NULL CHECK (type IN ('iep','plan504','evaluation','progress','other')),
    attendees TEXT NOT NULL, notes TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS meetings_by_child ON meetings(child_id, date);
  CREATE TABLE IF NOT EXISTS actions (
    id TEXT PRIMARY KEY NOT NULL, meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE RESTRICT, position INTEGER NOT NULL,
    text TEXT NOT NULL, owner_role TEXT NOT NULL, due_on TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('open','done','dropped')), resolved_on TEXT, drop_reason TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS actions_by_meeting ON actions(meeting_id, position);
  CREATE TABLE IF NOT EXISTS incidents (
    id TEXT PRIMARY KEY NOT NULL, child_id TEXT NOT NULL REFERENCES children(id) ON DELETE RESTRICT,
    date TEXT NOT NULL, time TEXT NOT NULL, what TEXT NOT NULL, place TEXT NOT NULL DEFAULT '', reported_by TEXT NOT NULL,
    learned_via TEXT NOT NULL, follow_up_needed INTEGER NOT NULL, follow_up_note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('logged','followUp','closed')), closed_on TEXT
  );
  CREATE INDEX IF NOT EXISTS incidents_by_child ON incidents(child_id, date);
  CREATE TABLE IF NOT EXISTS claims (
    id TEXT PRIMARY KEY NOT NULL, child_id TEXT NOT NULL REFERENCES children(id) ON DELETE RESTRICT,
    service_on TEXT NOT NULL, provider TEXT NOT NULL, service TEXT NOT NULL,
    charged_minor INTEGER NOT NULL CHECK (charged_minor > 0), paid_on TEXT, submitted_on TEXT, attempts INTEGER NOT NULL,
    reimbursed_minor INTEGER NOT NULL CHECK (reimbursed_minor >= 0), outcome_on TEXT,
    status TEXT NOT NULL CHECK (status IN ('unsubmitted','submitted','reimbursed','partly','denied','resubmitted','closed')),
    follow_up_on TEXT, closed_on TEXT, close_reason TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS claims_by_child ON claims(child_id, service_on);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('iepbinder.db');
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
