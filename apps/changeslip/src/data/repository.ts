import * as SQLite from 'expo-sqlite';
import {
  assertValidUpdate, createChangeOrder as takeNumber, deleteDraft, makeProject, makeSettings, DEFAULT_SETTINGS,
  type Backup, type ChangeOrder, type NewChangeOrder, type Project, type Settings, type Tombstone,
} from '../domain/index.ts';
import {
  CO_INSERT, CO_UPDATE, coParams, coUpdateParams, LINE_INSERT, lineParams, PROJECT_INSERT, projectParams, toChangeOrder, toLine,
  toProject, toTombstone,
} from './mappers';
import { SCHEMA, type CoRow, type LineRow, type ProjectRow, type TombRow } from './schema';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync('changeslip.db')
      .then(async (db) => { await db.execAsync(SCHEMA); return db; })
      .catch((error: unknown) => { databasePromise = null; throw error; });
  }
  return databasePromise;
}

const PROJECT_COLS = 'id, name, client, address, currency, original_minor, next_number, notes';
const CO_COLS = `id, project_id, number, title, description, reason, is_credit, time_impact_days, tax_bps, status, created_on, sent_on,
  approver_name, approved_on, approval_method, approval_note, rejected_on, rejection_note, voided_on, void_reason, void_from`;
const LINE_COLS = 'id, change_order_id, position, description, qty_hundredths, unit, unit_price_minor';

type Reader = Pick<SQLite.SQLiteDatabase, 'getAllAsync' | 'getFirstAsync'>;

function assemble(rows: readonly CoRow[], lineRows: readonly LineRow[]): ChangeOrder[] {
  const byCo = new Map<string, LineRow[]>();
  for (const l of lineRows) byCo.set(l.change_order_id, [...(byCo.get(l.change_order_id) ?? []), l]);
  return rows.map((r) => toChangeOrder(r, (byCo.get(r.id) ?? []).map(toLine)));
}

export async function listProjects(): Promise<Project[]> {
  const db = await getDB();
  return (await db.getAllAsync<ProjectRow>(`SELECT ${PROJECT_COLS} FROM projects ORDER BY created_at ASC, id ASC`)).map(toProject);
}

export async function listChangeOrders(): Promise<ChangeOrder[]> {
  const db = await getDB();
  const [rows, lines] = await Promise.all([
    db.getAllAsync<CoRow>(`SELECT ${CO_COLS} FROM change_orders ORDER BY project_id, number`),
    db.getAllAsync<LineRow>(`SELECT ${LINE_COLS} FROM line_items ORDER BY change_order_id, position`),
  ]);
  return assemble(rows, lines);
}

export async function listTombstones(): Promise<Tombstone[]> {
  const db = await getDB();
  return (await db.getAllAsync<TombRow>('SELECT project_id, number, deleted_on FROM deleted_numbers ORDER BY project_id, number')).map(toTombstone);
}

async function readChangeOrder(db: Reader, id: string): Promise<ChangeOrder | null> {
  const row = await db.getFirstAsync<CoRow>(`SELECT ${CO_COLS} FROM change_orders WHERE id = ?`, [id]);
  if (!row) return null;
  const lines = await db.getAllAsync<LineRow>(`SELECT ${LINE_COLS} FROM line_items WHERE change_order_id = ? ORDER BY position`, [id]);
  return assemble([row], lines)[0] ?? null;
}

/**
 * Saves a project. The number counter is never written here: a new project starts at 1 and the counter is only
 * advanced by {@link createChangeOrder}. Changing the currency after change orders exist is refused.
 */
export async function saveProject(input: Project): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const existing = await txn.getFirstAsync<ProjectRow>(`SELECT ${PROJECT_COLS} FROM projects WHERE id = ?`, [input.id]);
    if (!existing) {
      await txn.runAsync(PROJECT_INSERT, projectParams(makeProject({ ...input, nextNumber: 1 }), now));
      return;
    }
    const p = makeProject({ ...input, nextNumber: existing.next_number });
    const count = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM change_orders WHERE project_id = ?', [p.id]);
    if ((count?.n ?? 0) > 0 && p.currency !== existing.currency) throw new RangeError('The currency cannot change once a project has change orders');
    await txn.runAsync(
      'UPDATE projects SET name=?, client=?, address=?, currency=?, original_minor=?, notes=?, updated_at=? WHERE id=?',
      [p.name, p.client, p.address, p.currency, p.originalMinor, p.notes, now, p.id],
    );
  });
}

/** Deletes a project and, by cascade, its change orders and number history. Callers must confirm first. */
export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM projects WHERE id = ?', [id]);
}

/** Takes the project's next number and inserts the draft in one transaction. Returns the saved change order. */
export async function createChangeOrder(projectId: string, input: NewChangeOrder, today: string): Promise<ChangeOrder> {
  const db = await getDB();
  const now = new Date().toISOString();
  let saved: ChangeOrder | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<ProjectRow>(`SELECT ${PROJECT_COLS} FROM projects WHERE id = ?`, [projectId]);
    if (!row) throw new RangeError('That project no longer exists');
    const { project, co } = takeNumber(toProject(row), input, today);
    await txn.runAsync(CO_INSERT, coParams(co, now));
    for (const [i, l] of co.lines.entries()) await txn.runAsync(LINE_INSERT, lineParams(co.id, l, i));
    await txn.runAsync('UPDATE projects SET next_number = ?, updated_at = ? WHERE id = ?', [project.nextNumber, now, project.id]);
    saved = co;
  });
  if (!saved) throw new Error('The change order could not be saved');
  return saved;
}

/** Saves an edited draft or a status change. The stored row is checked against the status rules first. */
export async function saveChangeOrder(next: ChangeOrder): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const previous = await readChangeOrder(txn, next.id);
    if (!previous) throw new RangeError('That change order no longer exists');
    assertValidUpdate(previous, next);
    await txn.runAsync(CO_UPDATE, coUpdateParams(next, now));
    await txn.runAsync('DELETE FROM line_items WHERE change_order_id = ?', [next.id]);
    for (const [i, l] of next.lines.entries()) await txn.runAsync(LINE_INSERT, lineParams(next.id, l, i));
  });
}

/** Deletes a draft and records a tombstone so its number is never issued again. Callers must confirm first. */
export async function deleteDraftChangeOrder(id: string, today: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const co = await readChangeOrder(txn, id);
    if (!co) throw new RangeError('That change order no longer exists');
    const t = deleteDraft(co, today);
    await txn.runAsync('INSERT INTO deleted_numbers (project_id, number, deleted_on) VALUES (?, ?, ?)', [t.projectId, t.number, t.deletedOn]);
    await txn.runAsync('DELETE FROM change_orders WHERE id = ?', [id]);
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

/** Replaces everything with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM projects');
    for (const p of backup.projects) await txn.runAsync(PROJECT_INSERT, projectParams(p, now));
    for (const co of backup.changeOrders) {
      await txn.runAsync(CO_INSERT, coParams(co, now));
      for (const [i, l] of co.lines.entries()) await txn.runAsync(LINE_INSERT, lineParams(co.id, l, i));
    }
    for (const t of backup.tombstones) {
      await txn.runAsync('INSERT INTO deleted_numbers (project_id, number, deleted_on) VALUES (?, ?, ?)', [t.projectId, t.number, t.deletedOn]);
    }
    await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', ['settings', JSON.stringify(backup.settings)]);
  });
}

/** Removes every project, change order and number history, and the saved business details. Callers must confirm twice. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM projects');
    await txn.runAsync('DELETE FROM preferences');
  });
}
