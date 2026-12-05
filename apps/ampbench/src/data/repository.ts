import * as SQLite from 'expo-sqlite';
import { makeSaved, makeSheet, parseCalculationJson, type Backup, type SavedCalculation, type Sheet } from '../domain/index.ts';

type SheetRow = { id: string; name: string; note: string; created_at: string };
type CalcRow = { id: string; sheet_id: string; title: string; saved_at: string; payload: string };

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('ampbench.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS sheets (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS calculations (
      id TEXT PRIMARY KEY NOT NULL,
      sheet_id TEXT NOT NULL REFERENCES sheets(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      saved_at TEXT NOT NULL,
      payload TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS calculations_by_sheet ON calculations(sheet_id, saved_at);
    PRAGMA user_version = 1;
  `);
  return db;
}

function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

const toSheet = (r: SheetRow): Sheet => makeSheet({ id: r.id, name: r.name, note: r.note, createdAt: r.created_at });

const toSaved = (r: CalcRow): SavedCalculation => makeSaved({
  id: r.id, sheetId: r.sheet_id, title: r.title, savedAt: r.saved_at, calculation: parseCalculationJson(r.payload),
});

const SHEET_INSERT = 'INSERT INTO sheets (id, name, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?)';
const SHEET_UPSERT = `${SHEET_INSERT} ON CONFLICT(id) DO UPDATE SET name=excluded.name, note=excluded.note, updated_at=excluded.updated_at`;
const sheetParams = (s: Sheet, now: string) => [s.id, s.name, s.note, s.createdAt, now];
const CALC_INSERT = 'INSERT INTO calculations (id, sheet_id, title, saved_at, payload) VALUES (?, ?, ?, ?, ?)';
const calcParams = (c: SavedCalculation) => [c.id, c.sheetId, c.title, c.savedAt, JSON.stringify(c.calculation)];

export async function listSheets(): Promise<Sheet[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<SheetRow>('SELECT id, name, note, created_at FROM sheets ORDER BY created_at ASC');
  return rows.map(toSheet);
}

export async function listCalculations(): Promise<SavedCalculation[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<CalcRow>('SELECT id, sheet_id, title, saved_at, payload FROM calculations ORDER BY saved_at DESC');
  return rows.map(toSaved);
}

export async function saveSheet(sheet: Sheet): Promise<void> {
  const s = makeSheet(sheet);
  const db = await getDB();
  await db.runAsync(SHEET_UPSERT, sheetParams(s, new Date().toISOString()));
}

/** Deletes a sheet and, via cascade, its calculations. Callers must confirm with the user first. */
export async function deleteSheet(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM sheets WHERE id = ?', [id]);
}

/** Saves a calculation, creating its sheet first in the same transaction when `newSheet` is given. */
export async function saveCalculation(saved: SavedCalculation, newSheet: Sheet | null): Promise<void> {
  const c = makeSaved(saved);
  const s = newSheet ? makeSheet(newSheet) : null;
  if (s && s.id !== c.sheetId) throw new RangeError('The calculation belongs to another sheet');
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    if (s) await txn.runAsync(SHEET_INSERT, sheetParams(s, now));
    else await txn.runAsync('UPDATE sheets SET updated_at = ? WHERE id = ?', [now, c.sheetId]);
    await txn.runAsync(CALC_INSERT, calcParams(c));
  });
}

/** Callers must confirm with the user first. */
export async function deleteCalculation(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM calculations WHERE id = ?', [id]);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM calculations');
    await txn.runAsync('DELETE FROM sheets');
    for (const s of backup.sheets) await txn.runAsync(SHEET_INSERT, sheetParams(s, now));
    for (const c of backup.calculations) await txn.runAsync(CALC_INSERT, calcParams(c));
  });
}

/** Removes every sheet and calculation. Callers must confirm with the user first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM calculations');
    await txn.runAsync('DELETE FROM sheets');
  });
}
