import * as SQLite from 'expo-sqlite';
import { STARTER_ACTION_KEYS } from '../domain/corrective.ts';
import { exactLimit, scaleForRegion, type TempScale } from '../domain/temperature.ts';
import { newId } from '../domain/text.ts';
import { region, t } from '../i18n';
import { SCHEMA, SCHEMA_VERSION } from './schema.ts';

export type Executor = Pick<SQLite.SQLiteDatabase, 'runAsync' | 'getAllAsync' | 'getFirstAsync'>;

/** Inserts the editable starter corrective actions, worded in the device language. Safe to call inside a transaction. */
export async function seedActions(db: Executor): Promise<void> {
  for (const [position, key] of STARTER_ACTION_KEYS.entries()) {
    await db.runAsync('INSERT INTO actions (id, label, position) VALUES (?, ?, ?)', [newId('act'), t(key), position]);
  }
  await db.runAsync("INSERT INTO preferences (key, value) VALUES ('actions-seeded', 'true') ON CONFLICT(key) DO UPDATE SET value=excluded.value");
}

/** The scale temperatures are shown in: the one chosen in Settings, else the region's. */
export async function savedScale(db: Executor): Promise<TempScale> {
  const saved = await db.getFirstAsync<{ value: string }>("SELECT value FROM preferences WHERE key = 'scale'");
  return saved?.value === 'C' || saved?.value === 'F' ? saved.value : scaleForRegion(region);
}

/** Version 1.0.0 lost the exact value of limits typed in °F; this puts it back where a whole °F explains the stored one. */
export async function restoreExactLimits(db: Executor, scale: TempScale): Promise<void> {
  if (scale === 'C') return;
  const units = await db.getAllAsync<{ id: string; min_tenths: number | null; max_tenths: number | null }>('SELECT id, min_tenths, max_tenths FROM units');
  for (const u of units) {
    await db.runAsync('UPDATE units SET min_tenths = ?, max_tenths = ? WHERE id = ?', [exactLimit(u.min_tenths, scale), exactLimit(u.max_tenths, scale), u.id]);
  }
}

async function upgrade(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) >= SCHEMA_VERSION) return;
  await db.withExclusiveTransactionAsync(async (txn) => {
    await restoreExactLimits(txn, await savedScale(txn));
    await txn.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('coldhold.db');
  await db.execAsync(SCHEMA);
  await upgrade(db);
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
