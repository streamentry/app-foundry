import * as SQLite from 'expo-sqlite';
import {
  addItem, assertValidLineUpdate, closeInspection, createInspection, decideLine, deleteInspection, DEFAULT_SETTINGS, makeItem, makeLine,
  makeSettings, reopenInspection, reopenLine, setGrade, updateVehicle,
  type Backup, type DecisionRecord, type EstimateLine, type Grade, type Inspection, type InspectionFields, type Item, type Settings, type Tombstone,
} from '../domain/index.ts';
import {
  INSPECTION_COLS, INSPECTION_INSERT, INSPECTION_UPDATE, inspectionParams, inspectionUpdateParams, ITEM_COLS, ITEM_INSERT, itemParams,
  LINE_COLS, LINE_INSERT, LINE_UPDATE, lineParams, lineUpdateParams, toInspection, toItem, toLine, toTombstone,
} from './mappers';
import { SCHEMA, SCHEMA_VERSION, type InspectionRow, type ItemRow, type LineRow, type TombRow } from './schema';

export const DATABASE_NAME = 'liftsheet.db';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) > SCHEMA_VERSION) throw new Error('These records were saved by a newer version of LiftSheet.');
  await db.execAsync(SCHEMA);
  return db;
}

function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => { databasePromise = null; throw error; });
  }
  return databasePromise;
}

type Reader = Pick<SQLite.SQLiteDatabase, 'getAllAsync' | 'getFirstAsync'>;
type Writer = Reader & Pick<SQLite.SQLiteDatabase, 'runAsync'>;

export async function listInspections(): Promise<Inspection[]> {
  const db = await getDB();
  return (await db.getAllAsync<InspectionRow>(`SELECT ${INSPECTION_COLS} FROM inspections ORDER BY number`)).map(toInspection);
}

export async function listItems(): Promise<Item[]> {
  const db = await getDB();
  return (await db.getAllAsync<ItemRow>(`SELECT ${ITEM_COLS} FROM items ORDER BY inspection_id, position`)).map(toItem);
}

export async function listLines(): Promise<EstimateLine[]> {
  const db = await getDB();
  return (await db.getAllAsync<LineRow>(`SELECT ${LINE_COLS} FROM estimate_lines ORDER BY inspection_id, position`)).map(toLine);
}

export async function listTombstones(): Promise<Tombstone[]> {
  const db = await getDB();
  return (await db.getAllAsync<TombRow>('SELECT number, deleted_on FROM deleted_numbers ORDER BY number')).map(toTombstone);
}

export async function getNextNumber(): Promise<number> {
  const db = await getDB();
  return (await db.getFirstAsync<{ value: number }>("SELECT value FROM counters WHERE name = 'inspection'"))?.value ?? 1;
}

async function readInspection(db: Reader, id: string): Promise<Inspection> {
  const row = await db.getFirstAsync<InspectionRow>(`SELECT ${INSPECTION_COLS} FROM inspections WHERE id = ?`, [id]);
  if (!row) throw new RangeError('That inspection no longer exists');
  return toInspection(row);
}

async function readItem(db: Reader, id: string): Promise<Item> {
  const row = await db.getFirstAsync<ItemRow>(`SELECT ${ITEM_COLS} FROM items WHERE id = ?`, [id]);
  if (!row) throw new RangeError('That system no longer exists');
  return toItem(row);
}

async function readLine(db: Reader, id: string): Promise<EstimateLine> {
  const row = await db.getFirstAsync<LineRow>(`SELECT ${LINE_COLS} FROM estimate_lines WHERE id = ?`, [id]);
  if (!row) throw new RangeError('That estimate line no longer exists');
  return toLine(row);
}

async function readItemLines(db: Reader, itemId: string): Promise<EstimateLine[]> {
  return (await db.getAllAsync<LineRow>(`SELECT ${LINE_COLS} FROM estimate_lines WHERE item_id = ? ORDER BY position`, [itemId])).map(toLine);
}

async function transact(run: (txn: Writer) => Promise<void>): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => { await run(txn); });
}

/** Takes the next number and inserts the inspection with its starter systems in one transaction. Returns the new inspection. */
export async function createInspectionRecord(fields: InspectionFields, settings: Settings, today: string): Promise<Inspection> {
  const now = new Date().toISOString();
  let saved: Inspection | null = null;
  await transact(async (txn) => {
    const counter = await txn.getFirstAsync<{ value: number }>("SELECT value FROM counters WHERE name = 'inspection'");
    const made = createInspection(counter?.value ?? 1, fields, settings, today);
    await txn.runAsync(INSPECTION_INSERT, inspectionParams(made.inspection, now));
    for (const item of made.items) await txn.runAsync(ITEM_INSERT, itemParams(item));
    await txn.runAsync("UPDATE counters SET value = ? WHERE name = 'inspection'", [made.nextNumber]);
    saved = made.inspection;
  });
  if (!saved) throw new Error('The inspection could not be saved');
  return saved;
}

export async function saveVehicle(id: string, fields: InspectionFields): Promise<void> {
  const now = new Date().toISOString();
  await transact(async (txn) => {
    const lines = (await txn.getAllAsync<LineRow>(`SELECT ${LINE_COLS} FROM estimate_lines WHERE inspection_id = ?`, [id])).map(toLine);
    const next = updateVehicle(await readInspection(txn, id), fields, lines);
    await txn.runAsync(INSPECTION_UPDATE, inspectionUpdateParams(next, now));
  });
}

export async function setInspectionStatus(id: string, status: Inspection['status']): Promise<void> {
  const now = new Date().toISOString();
  await transact(async (txn) => {
    const current = await readInspection(txn, id);
    const next = status === 'done' ? closeInspection(current) : reopenInspection(current);
    await txn.runAsync(INSPECTION_UPDATE, inspectionUpdateParams(next, now));
  });
}

/** Deletes the inspection with its systems and lines, and keeps its number as a skipped number. Callers must confirm first. */
export async function deleteInspectionRecord(id: string, today: string): Promise<void> {
  await transact(async (txn) => {
    const t = deleteInspection(await readInspection(txn, id), today);
    await txn.runAsync('INSERT INTO deleted_numbers (number, deleted_on) VALUES (?, ?)', [t.number, t.deletedOn]);
    await txn.runAsync('DELETE FROM inspections WHERE id = ?', [id]);
  });
}

export async function setItemGrade(itemId: string, grade: Grade): Promise<void> {
  await transact(async (txn) => {
    const next = setGrade(await readItem(txn, itemId), grade, await readItemLines(txn, itemId));
    await txn.runAsync('UPDATE items SET grade = ? WHERE id = ?', [next.grade, next.id]);
  });
}

export async function saveItemText(itemId: string, name: string, note: string): Promise<void> {
  await transact(async (txn) => {
    const next = makeItem({ ...(await readItem(txn, itemId)), name, note });
    await txn.runAsync('UPDATE items SET name = ?, note = ? WHERE id = ?', [next.name, next.note, next.id]);
  });
}

export async function addSystem(inspectionId: string, name: string): Promise<void> {
  await transact(async (txn) => {
    await readInspection(txn, inspectionId);
    const existing = (await txn.getAllAsync<ItemRow>(`SELECT ${ITEM_COLS} FROM items WHERE inspection_id = ?`, [inspectionId])).map(toItem);
    await txn.runAsync(ITEM_INSERT, itemParams(addItem(inspectionId, existing, name)));
  });
}

/** Removes a system and, by cascade, its estimate lines. Callers must confirm first. A system whose line is decided cannot go. */
export async function deleteSystem(itemId: string): Promise<void> {
  await transact(async (txn) => {
    if ((await readItemLines(txn, itemId)).some((l) => l.decision !== 'pending')) throw new RangeError('This system has a decided estimate line. Reopen it first');
    await txn.runAsync('DELETE FROM items WHERE id = ?', [itemId]);
  });
}

/** Inserts a new pending line or saves an edit. A stored line is re-checked against the decision rules. */
export async function saveLine(line: EstimateLine): Promise<void> {
  await transact(async (txn) => {
    const exists = await txn.getFirstAsync<{ id: string }>('SELECT id FROM estimate_lines WHERE id = ?', [line.id]);
    if (exists) {
      assertValidLineUpdate(await readLine(txn, line.id), line);
      await txn.runAsync(LINE_UPDATE, lineUpdateParams(line));
      return;
    }
    await assertLineTarget(txn, line);
    await txn.runAsync(LINE_INSERT, lineParams(line));
  });
}

async function assertLineTarget(txn: Reader, line: EstimateLine): Promise<void> {
  await readInspection(txn, line.inspectionId);
  if (line.itemId === null) return;
  const item = await readItem(txn, line.itemId);
  if (item.inspectionId !== line.inspectionId || (item.grade !== 'watch' && item.grade !== 'fix')) {
    throw new RangeError('Estimate lines go on a system graded WATCH or FIX');
  }
}

/** Deletes a line that is still awaiting a decision. Decided lines stay as history until reopened. Callers must confirm first. */
export async function deleteLine(id: string): Promise<void> {
  await transact(async (txn) => {
    if ((await readLine(txn, id)).decision !== 'pending') throw new RangeError('A decided line stays on the sheet. Reopen it to remove it');
    await txn.runAsync('DELETE FROM estimate_lines WHERE id = ?', [id]);
  });
}

export async function decideLineRecord(id: string, decision: 'approved' | 'declined', record: DecisionRecord): Promise<void> {
  await transact(async (txn) => {
    const previous = await readLine(txn, id);
    const next = decideLine(previous, decision, record);
    assertValidLineUpdate(previous, next);
    await txn.runAsync(LINE_UPDATE, lineUpdateParams(makeLine(next)));
  });
}

export async function reopenLineRecord(id: string): Promise<void> {
  await transact(async (txn) => {
    const previous = await readLine(txn, id);
    const next = reopenLine(previous);
    assertValidLineUpdate(previous, next);
    await txn.runAsync(LINE_UPDATE, lineUpdateParams(next));
  });
}

export async function loadSettings(): Promise<Settings> {
  const raw = await getPreference('settings');
  if (!raw) return DEFAULT_SETTINGS;
  try { return makeSettings(JSON.parse(raw) as Settings); } catch { return DEFAULT_SETTINGS; }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await setPreference('settings', JSON.stringify(makeSettings(settings)));
}

async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, value]);
}

/**
 * Replaces everything with a validated backup in one transaction; nothing changes if any row fails. The number counter
 * only moves forward: it becomes the larger of the current counter and the backup's, so a restore never reissues a number.
 */
export async function replaceAll(backup: Backup): Promise<void> {
  const now = new Date().toISOString();
  await transact(async (txn) => {
    const counter = await txn.getFirstAsync<{ value: number }>("SELECT value FROM counters WHERE name = 'inspection'");
    await txn.runAsync('DELETE FROM inspections');
    await txn.runAsync('DELETE FROM deleted_numbers');
    for (const i of backup.inspections) await txn.runAsync(INSPECTION_INSERT, inspectionParams(i, now));
    for (const it of backup.items) await txn.runAsync(ITEM_INSERT, itemParams(it));
    for (const l of backup.lines) await txn.runAsync(LINE_INSERT, lineParams(l));
    for (const t of backup.tombstones) await txn.runAsync('INSERT INTO deleted_numbers (number, deleted_on) VALUES (?, ?)', [t.number, t.deletedOn]);
    await txn.runAsync("UPDATE counters SET value = ? WHERE name = 'inspection'", [Math.max(counter?.value ?? 1, backup.nextNumber)]);
    await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', ['settings', JSON.stringify(backup.settings)]);
  });
}

/** Removes every inspection, number history and the saved shop details. The counter is kept so numbers are still never reused. */
export async function deleteAllRecords(): Promise<void> {
  await transact(async (txn) => {
    await txn.runAsync('DELETE FROM inspections');
    await txn.runAsync('DELETE FROM deleted_numbers');
    await txn.runAsync('DELETE FROM preferences');
  });
}

/** Recovery: erases the unreadable database file. Callers must offer a copy first and confirm twice. */
export async function resetDatabaseFile(): Promise<void> {
  databasePromise = null;
  await SQLite.deleteDatabaseAsync(DATABASE_NAME);
}
