import * as SQLite from 'expo-sqlite';
import {
  makeArea, makeSite, makeTask, parseVisit,
  type Addendum, type Area, type Collections, type Site, type Task, type Visit,
} from '../domain/index.ts';
import { DB_NAME, SCHEMA_SQL } from './schema';
import {
  groupBy, SITE_COLUMNS, toAddendum, toArea, toResult, toSite, toTask, toVisit,
  type AddendumRow, type AreaRow, type ResultRow, type SiteRow, type TaskRow, type VisitRow,
} from './rows';

type Db = SQLite.SQLiteDatabase;
type Writer = Pick<Db, 'runAsync'>;

let databasePromise: Promise<Db> | null = null;

async function initialize(): Promise<Db> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync(SCHEMA_SQL);
  return db;
}

function getDB(): Promise<Db> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

/** Deletes the database file. Callers must offer a backup export and confirm with the user first. */
export async function resetDatabase(): Promise<void> {
  try {
    const db = await databasePromise?.catch(() => null);
    await db?.closeAsync();
  } finally {
    databasePromise = null;
  }
  await SQLite.deleteDatabaseAsync(DB_NAME);
}

export async function loadCollections(): Promise<Collections> {
  const db = await getDB();
  const [sites, areas, tasks, visits, results, addenda] = await Promise.all([
    db.getAllAsync<SiteRow>(`SELECT ${SITE_COLUMNS} FROM sites ORDER BY created_at ASC, name ASC`),
    db.getAllAsync<AreaRow>('SELECT id, site_id, name, position FROM areas ORDER BY position ASC'),
    db.getAllAsync<TaskRow>('SELECT id, site_id, area_id, name, position FROM tasks ORDER BY position ASC'),
    db.getAllAsync<VisitRow>(
      'SELECT id, site_id, date, cleaner, started_at, ended_at, duration_minutes, notes, void_reason, voided_at FROM visits ORDER BY started_at DESC',
    ),
    db.getAllAsync<ResultRow>(
      'SELECT visit_id, task_id, position, area_name, task_name, state, skip_reason, note FROM results ORDER BY visit_id, position ASC',
    ),
    db.getAllAsync<AddendumRow>('SELECT id, visit_id, text, at FROM addenda ORDER BY at ASC'),
  ]);
  const resultsBy = groupBy(results, (r) => r.visit_id);
  const addendaBy = groupBy(addenda, (a) => a.visit_id);
  return {
    sites: sites.map(toSite),
    areas: areas.map(toArea),
    tasks: tasks.map(toTask),
    visits: visits.map((v) => toVisit(v, (resultsBy.get(v.id) ?? []).map(toResult), (addendaBy.get(v.id) ?? []).map(toAddendum))),
  };
}

const SITE_UPSERT = `INSERT INTO sites (${SITE_COLUMNS}, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name, address=excluded.address, contact_name=excluded.contact_name,
  contact_phone=excluded.contact_phone, contact_email=excluded.contact_email, weekdays=excluded.weekdays,
  window_start=excluded.window_start, window_end=excluded.window_end, start_date=excluded.start_date`;

const siteParams = (s: Site, now: number) => [
  s.id, s.name, s.address, s.contactName, s.contactPhone, s.contactEmail, s.weekdays, s.windowStart, s.windowEnd, s.startDate, now,
];

const AREA_UPSERT = `INSERT INTO areas (id, site_id, name, position) VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name, position=excluded.position`;
const TASK_UPSERT = `INSERT INTO tasks (id, site_id, area_id, name, position) VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name, position=excluded.position`;

export async function saveSite(site: Site): Promise<void> {
  const s = makeSite(site);
  const db = await getDB();
  await db.runAsync(SITE_UPSERT, siteParams(s, Date.now()));
}

/** Removes a site with its checklist and visit history. Callers must confirm with the user first. */
export async function deleteSite(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM sites WHERE id = ?', [id]);
}

export async function saveArea(area: Area): Promise<void> {
  const a = makeArea(area);
  const db = await getDB();
  await db.runAsync(AREA_UPSERT, [a.id, a.siteId, a.name, a.position]);
}

/** Deletes the area and its tasks. Past visits keep their own snapshot of the task names. */
export async function deleteArea(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM areas WHERE id = ?', [id]);
}

export async function saveTask(task: Task): Promise<void> {
  const t = makeTask(task);
  const db = await getDB();
  await db.runAsync(TASK_UPSERT, [t.id, t.siteId, t.areaId, t.name, t.position]);
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
}

const VISIT_INSERT = `INSERT INTO visits (id, site_id, date, cleaner, started_at, ended_at, duration_minutes, notes, void_reason, voided_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const RESULT_INSERT = `INSERT INTO results (visit_id, task_id, position, area_name, task_name, state, skip_reason, note)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
const ADDENDUM_INSERT = 'INSERT INTO addenda (id, visit_id, text, at) VALUES (?, ?, ?, ?)';

async function insertVisit(w: Writer, v: Visit): Promise<void> {
  await w.runAsync(VISIT_INSERT, [v.id, v.siteId, v.date, v.cleaner, v.startedAt, v.endedAt, v.durationMinutes, v.notes, v.voidReason, v.voidedAt]);
  for (const r of v.results) {
    await w.runAsync(RESULT_INSERT, [v.id, r.taskId, r.position, r.areaName, r.taskName, r.state, r.skipReason, r.note]);
  }
  for (const a of v.addenda) await w.runAsync(ADDENDUM_INSERT, [a.id, a.visitId, a.text, a.at]);
}

/** Inserts a freshly started visit with its checklist snapshot. */
export async function createVisit(visit: Visit): Promise<void> {
  const v = parseVisit(visit);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => insertVisit(txn, v));
}

/** Writes one task result of an open visit. */
export async function saveResult(visit: Visit, taskId: string): Promise<void> {
  const r = visit.results.find((x) => x.taskId === taskId);
  if (!r) throw new RangeError('That task is not part of this visit');
  const db = await getDB();
  await db.runAsync(
    'UPDATE results SET state = ?, skip_reason = ?, note = ? WHERE visit_id = ? AND task_id = ?',
    [r.state, r.skipReason, r.note, visit.id, taskId],
  );
}

/** Persists the visit's own fields (cleaner, notes, end, duration, void). Results and addenda are separate. */
export async function saveVisitFields(visit: Visit): Promise<void> {
  const v = parseVisit(visit);
  const db = await getDB();
  await db.runAsync(
    'UPDATE visits SET cleaner = ?, notes = ?, ended_at = ?, duration_minutes = ?, void_reason = ?, voided_at = ? WHERE id = ?',
    [v.cleaner, v.notes, v.endedAt, v.durationMinutes, v.voidReason, v.voidedAt, v.id],
  );
}

export async function saveAddendum(a: Addendum): Promise<void> {
  const db = await getDB();
  await db.runAsync(ADDENDUM_INSERT, [a.id, a.visitId, a.text, a.at]);
}

/** Replaces everything with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(data: Collections): Promise<void> {
  const db = await getDB();
  const now = Date.now();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM sites');
    for (const s of data.sites) await txn.runAsync(SITE_UPSERT, siteParams(s, now));
    for (const a of data.areas) await txn.runAsync(AREA_UPSERT, [a.id, a.siteId, a.name, a.position]);
    for (const t of data.tasks) await txn.runAsync(TASK_UPSERT, [t.id, t.siteId, t.areaId, t.name, t.position]);
    for (const v of data.visits) await insertVisit(txn, v);
  });
}

/** Removes every site, checklist and visit. Preferences stay. Callers must confirm with the user first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM sites');
}

export async function loadPreferences(): Promise<Record<string, string>> {
  const db = await getDB();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM preferences');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync(
    'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [key, value],
  );
}

/** Removes all preferences (used by delete-all). */
export async function clearPreferences(): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM preferences');
}
