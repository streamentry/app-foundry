import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    business_name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, invoice_prefix TEXT NOT NULL,
    terms TEXT NOT NULL, currency TEXT NOT NULL, setup_done INTEGER NOT NULL,
    next_quote INTEGER NOT NULL, next_invoice INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS price_items (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL, unit TEXT NOT NULL,
    price_minor INTEGER, position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY NOT NULL,
    number INTEGER NOT NULL UNIQUE,
    customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    job_address TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('draft','sent','accepted','declined','invoiced','void')),
    discount_minor INTEGER NOT NULL DEFAULT 0, tax_bps INTEGER NOT NULL DEFAULT 0, notes TEXT NOT NULL DEFAULT '',
    created_on TEXT NOT NULL, sent_on TEXT, declined_on TEXT,
    accepted_name TEXT, accepted_on TEXT, accepted_method TEXT, accepted_note TEXT,
    void_on TEXT, void_reason TEXT, invoice_id TEXT
  );
  CREATE INDEX IF NOT EXISTS quotes_by_number ON quotes(number);
  CREATE TABLE IF NOT EXISTS quote_lines (
    id TEXT PRIMARY KEY NOT NULL, quote_id TEXT NOT NULL REFERENCES quotes(id) ON DELETE CASCADE, position INTEGER NOT NULL,
    kind TEXT NOT NULL, description TEXT NOT NULL, qty_hundredths INTEGER NOT NULL CHECK (qty_hundredths > 0),
    unit TEXT NOT NULL, unit_price_minor INTEGER NOT NULL CHECK (unit_price_minor >= 0)
  );
  CREATE INDEX IF NOT EXISTS lines_by_quote ON quote_lines(quote_id, position);
  CREATE TABLE IF NOT EXISTS tombstones (number INTEGER PRIMARY KEY NOT NULL, deleted_on TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY NOT NULL, number INTEGER NOT NULL UNIQUE, label TEXT NOT NULL,
    quote_id TEXT NOT NULL UNIQUE REFERENCES quotes(id) ON DELETE RESTRICT,
    created_on TEXT NOT NULL, snapshot TEXT NOT NULL, void_on TEXT, void_reason TEXT
  );
  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY NOT NULL, quote_id TEXT NOT NULL REFERENCES quotes(id) ON DELETE RESTRICT, invoice_id TEXT,
    kind TEXT NOT NULL CHECK (kind IN ('deposit','payment')), amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
    date TEXT NOT NULL, method TEXT NOT NULL, note TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS payments_by_quote ON payments(quote_id);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('cabquote.db');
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
