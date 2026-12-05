import * as SQLite from 'expo-sqlite';
import { starterTemplates } from '../domain/model';
import { SCHEMA_SQL } from './schema';

export type Db = SQLite.SQLiteDatabase;
export type Txn = Parameters<Parameters<Db['withExclusiveTransactionAsync']>[0]>[0];

const SEEDED = 'templates-seeded';
let databasePromise: Promise<Db> | null = null;

export const TEMPLATE_INSERT = 'INSERT INTO templates (id, name, interval_months, created_at) VALUES (?, ?, ?, ?)';

/** Inserts the generic starter task names. They are ordinary rows the user can edit or delete. */
export async function seedStarterTemplates(db: Db | Txn): Promise<void> {
  const now = new Date().toISOString();
  for (const t of starterTemplates()) await db.runAsync(`INSERT OR IGNORE INTO templates (id, name, interval_months, created_at) VALUES (?, ?, ?, ?)`, [t.id, t.name, t.intervalMonths, now]);
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [SEEDED, 'true']);
}

async function initialize(): Promise<Db> {
  const db = await SQLite.openDatabaseAsync('hoistlog.db');
  await db.execAsync(SCHEMA_SQL);
  const seeded = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [SEEDED]);
  if (!seeded) await seedStarterTemplates(db);
  return db;
}

export function getDB(): Promise<Db> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}
