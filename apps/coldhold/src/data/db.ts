import * as SQLite from 'expo-sqlite';
import { STARTER_ACTIONS } from '../domain/corrective.ts';
import { newId } from '../domain/text.ts';
import { SCHEMA } from './schema.ts';

export type Executor = Pick<SQLite.SQLiteDatabase, 'runAsync' | 'getAllAsync' | 'getFirstAsync'>;

/** Inserts the editable starter corrective actions. Safe to call inside a transaction. */
export async function seedActions(db: Executor): Promise<void> {
  for (const [position, label] of STARTER_ACTIONS.entries()) {
    await db.runAsync('INSERT INTO actions (id, label, position) VALUES (?, ?, ?)', [newId('act'), label, position]);
  }
  await db.runAsync("INSERT INTO preferences (key, value) VALUES ('actions-seeded', 'true') ON CONFLICT(key) DO UPDATE SET value=excluded.value");
}

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('coldhold.db');
  await db.execAsync(SCHEMA);
  const seeded = await db.getFirstAsync<{ value: string }>("SELECT value FROM preferences WHERE key = 'actions-seeded'");
  if (!seeded) await db.withExclusiveTransactionAsync(async (txn) => seedActions(txn));
  return db;
}

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}
