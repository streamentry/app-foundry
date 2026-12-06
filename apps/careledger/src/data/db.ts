import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1), currency TEXT NOT NULL, setup_done INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS recipients (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS bills (
    id TEXT PRIMARY KEY NOT NULL,
    recipient_id TEXT REFERENCES recipients(id) ON DELETE RESTRICT,
    provider TEXT NOT NULL, service_date TEXT NOT NULL, received_date TEXT NOT NULL,
    billed_minor INTEGER NOT NULL CHECK (billed_minor >= 0), asked_minor INTEGER NOT NULL CHECK (asked_minor >= 0),
    due_date TEXT,
    state TEXT NOT NULL CHECK (state IN ('received','matched','pay','question','paid','appealPrep','appealSent','decided','closed','void')),
    st_billed INTEGER, st_allowed INTEGER, st_plan_paid INTEGER, st_share INTEGER,
    pay_date TEXT, pay_amount INTEGER, pay_method TEXT, pay_note TEXT,
    outcome TEXT, appeal_by TEXT, void_on TEXT, void_reason TEXT
  );
  CREATE INDEX IF NOT EXISTS bills_by_state ON bills(state, received_date);
  CREATE TABLE IF NOT EXISTS bill_events (
    id TEXT PRIMARY KEY NOT NULL, bill_id TEXT NOT NULL REFERENCES bills(id) ON DELETE RESTRICT, position INTEGER NOT NULL,
    on_date TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS events_by_bill ON bill_events(bill_id, position);
  CREATE TABLE IF NOT EXISTS bill_steps (
    id TEXT PRIMARY KEY NOT NULL, bill_id TEXT NOT NULL REFERENCES bills(id) ON DELETE RESTRICT, position INTEGER NOT NULL,
    title TEXT NOT NULL, done INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS steps_by_bill ON bill_steps(bill_id, position);
  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY NOT NULL, recipient_id TEXT REFERENCES recipients(id) ON DELETE RESTRICT, date TEXT NOT NULL,
    category TEXT NOT NULL, amount_minor INTEGER NOT NULL CHECK (amount_minor > 0), paid_by TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS expenses_by_date ON expenses(date);
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, due_date TEXT NOT NULL, repeat TEXT NOT NULL,
    anchor_day INTEGER NOT NULL, done INTEGER NOT NULL, done_on TEXT
  );
  PRAGMA user_version = 1;
`;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('careledger.db');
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

export const TABLES = ['bill_steps', 'bill_events', 'bills', 'expenses', 'tasks', 'recipients', 'settings'] as const;
