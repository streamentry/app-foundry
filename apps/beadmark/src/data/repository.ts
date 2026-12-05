import * as SQLite from 'expo-sqlite';
import {
  DEFAULT_LEAD_DAYS, DEFAULT_WINDOW_DAYS, makeDefectType, makeProject, makeQualification, makeSettings, makeTicket, makeWelder,
  STARTER_DEFECTS, validateDataset,
  type Dataset, type DefectType, type Process, type Project, type Qualification, type Result, type Settings, type Ticket, type Welder,
} from '../domain';

type WelderRow = { id: string; stamp: string; name: string; notes: string };
type QualRow = { id: string; welder_id: string; process: Process; positions: string; qualified_on: string; note: string };
type ProjectRow = { id: string; name: string; notes: string };
type DefectRow = { id: string; label: string };
type TicketRow = {
  id: string; project_id: string; joint_id: string; date: string; welder_id: string; process: Process; position: string;
  wps: string; result: Result; defect: string; note: string; corrects_id: string | null; logged_at: string;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS welders (
    id TEXT PRIMARY KEY NOT NULL,
    stamp TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS qualifications (
    id TEXT PRIMARY KEY NOT NULL,
    welder_id TEXT NOT NULL REFERENCES welders(id) ON DELETE CASCADE,
    process TEXT NOT NULL,
    positions TEXT NOT NULL DEFAULT '',
    qualified_on TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    UNIQUE (welder_id, process)
  );
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS defect_types (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL UNIQUE COLLATE NOCASE,
    sort INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
    joint_id TEXT NOT NULL,
    date TEXT NOT NULL,
    welder_id TEXT NOT NULL REFERENCES welders(id) ON DELETE RESTRICT,
    process TEXT NOT NULL,
    position TEXT NOT NULL DEFAULT '',
    wps TEXT NOT NULL DEFAULT '',
    result TEXT NOT NULL CHECK (result IN ('ACCEPT', 'REJECT')),
    defect TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    corrects_id TEXT UNIQUE REFERENCES tickets(id),
    logged_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tickets_by_welder ON tickets(welder_id, process, date);
  CREATE INDEX IF NOT EXISTS tickets_by_project ON tickets(project_id, date);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

async function seedDefects(db: SQLite.SQLiteDatabase): Promise<void> {
  const seeded = await db.getFirstAsync<{ value: string }>("SELECT value FROM preferences WHERE key = 'defects-seeded'");
  if (seeded) return;
  for (const [i, d] of STARTER_DEFECTS.entries()) {
    await db.runAsync('INSERT OR IGNORE INTO defect_types (id, label, sort) VALUES (?, ?, ?)', [d.id, d.label, i]);
  }
  await db.runAsync("INSERT INTO preferences (key, value) VALUES ('defects-seeded', 'true') ON CONFLICT(key) DO NOTHING");
}

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('beadmark.db');
  await db.execAsync(SCHEMA);
  await seedDefects(db);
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

const stamp = (): string => new Date().toISOString();

const WELDER_SQL = `INSERT INTO welders (id, stamp, name, notes, updated_at) VALUES (?, ?, ?, ?, ?)`;
const QUAL_SQL = `INSERT INTO qualifications (id, welder_id, process, positions, qualified_on, note, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`;
const PROJECT_SQL = `INSERT INTO projects (id, name, notes, updated_at) VALUES (?, ?, ?, ?)`;
const DEFECT_SQL = `INSERT INTO defect_types (id, label, sort) VALUES (?, ?, ?)`;
const TICKET_SQL = `INSERT INTO tickets (id, project_id, joint_id, date, welder_id, process, position, wps, result, defect, note, corrects_id, logged_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

const welderParams = (w: Welder, now: string) => [w.id, w.stamp, w.name, w.notes, now];
const qualParams = (q: Qualification, now: string) => [q.id, q.welderId, q.process, q.positions, q.qualifiedOn, q.note, now];
const projectParams = (p: Project, now: string) => [p.id, p.name, p.notes, now];
const ticketParams = (t: Ticket) => [
  t.id, t.projectId, t.jointId, t.date, t.welderId, t.process, t.position, t.wps, t.result, t.defect, t.note, t.correctsId, t.loggedAt,
];

async function loadSettings(db: SQLite.SQLiteDatabase): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>("SELECT key, value FROM preferences WHERE key IN ('window-days', 'lead-days')");
  const get = (key: string, fallback: number): number => {
    const n = Number(rows.find((r) => r.key === key)?.value);
    return Number.isInteger(n) ? n : fallback;
  };
  return makeSettings({ windowDays: get('window-days', DEFAULT_WINDOW_DAYS), leadDays: get('lead-days', DEFAULT_LEAD_DAYS) });
}

/** Reads every record. Rows are re-validated on the way out, so a damaged row surfaces as an error instead of bad data. */
export async function loadDataset(): Promise<Dataset> {
  const db = await getDB();
  const [w, q, p, d, t, settings] = await Promise.all([
    db.getAllAsync<WelderRow>('SELECT id, stamp, name, notes FROM welders ORDER BY stamp'),
    db.getAllAsync<QualRow>('SELECT id, welder_id, process, positions, qualified_on, note FROM qualifications ORDER BY qualified_on'),
    db.getAllAsync<ProjectRow>('SELECT id, name, notes FROM projects ORDER BY name'),
    db.getAllAsync<DefectRow>('SELECT id, label FROM defect_types ORDER BY sort, label'),
    db.getAllAsync<TicketRow>(
      'SELECT id, project_id, joint_id, date, welder_id, process, position, wps, result, defect, note, corrects_id, logged_at FROM tickets ORDER BY date, logged_at',
    ),
    loadSettings(db),
  ]);
  return validateDataset({
    welders: w.map((r) => ({ id: r.id, stamp: r.stamp, name: r.name, notes: r.notes })),
    qualifications: q.map((r) => ({ id: r.id, welderId: r.welder_id, process: r.process, positions: r.positions, qualifiedOn: r.qualified_on, note: r.note })),
    projects: p.map((r) => ({ id: r.id, name: r.name, notes: r.notes })),
    defectTypes: d.map((r) => ({ id: r.id, label: r.label })),
    tickets: t.map((r) => ({
      id: r.id, projectId: r.project_id, jointId: r.joint_id, date: r.date, welderId: r.welder_id, process: r.process,
      position: r.position, wps: r.wps, result: r.result, defect: r.defect, note: r.note, correctsId: r.corrects_id, loggedAt: r.logged_at,
    })),
    settings,
  });
}

export async function saveWelder(input: Welder): Promise<void> {
  const w = makeWelder(input);
  const db = await getDB();
  await db.runAsync(
    `${WELDER_SQL} ON CONFLICT(id) DO UPDATE SET stamp=excluded.stamp, name=excluded.name, notes=excluded.notes, updated_at=excluded.updated_at`,
    welderParams(w, stamp()),
  );
}

/** Refuses when the welder has tickets: tickets are permanent records. */
export async function deleteWelder(id: string): Promise<void> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM tickets WHERE welder_id = ?', [id]);
  if ((row?.n ?? 0) > 0) throw new RangeError('This welder has logged tickets, which are permanent records.');
  await db.runAsync('DELETE FROM welders WHERE id = ?', [id]);
}

export async function saveQualification(input: Qualification): Promise<void> {
  const q = makeQualification(input);
  const db = await getDB();
  await db.runAsync(
    `${QUAL_SQL} ON CONFLICT(id) DO UPDATE SET process=excluded.process, positions=excluded.positions,
      qualified_on=excluded.qualified_on, note=excluded.note, updated_at=excluded.updated_at`,
    qualParams(q, stamp()),
  );
}

export async function deleteQualification(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM qualifications WHERE id = ?', [id]);
}

export async function saveProject(input: Project): Promise<void> {
  const p = makeProject(input);
  const db = await getDB();
  await db.runAsync(
    `${PROJECT_SQL} ON CONFLICT(id) DO UPDATE SET name=excluded.name, notes=excluded.notes, updated_at=excluded.updated_at`,
    projectParams(p, stamp()),
  );
}

/** Refuses when the project has tickets: tickets are permanent records. */
export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM tickets WHERE project_id = ?', [id]);
  if ((row?.n ?? 0) > 0) throw new RangeError('This project has logged tickets, which are permanent records.');
  await db.runAsync('DELETE FROM projects WHERE id = ?', [id]);
}

/** Insert only: there is deliberately no way to update or delete a single logged ticket. */
export async function insertTicket(input: Ticket): Promise<void> {
  const t = makeTicket(input);
  const db = await getDB();
  await db.runAsync(TICKET_SQL, ticketParams(t));
}

export async function addDefectType(input: DefectType): Promise<void> {
  const d = makeDefectType(input);
  const db = await getDB();
  const row = await db.getFirstAsync<{ next: number }>('SELECT COALESCE(MAX(sort), -1) + 1 AS next FROM defect_types');
  await db.runAsync(DEFECT_SQL, [d.id, d.label, row?.next ?? 0]);
}

/** Past tickets keep the label they were logged with. The last remaining type cannot be removed. */
export async function removeDefectType(id: string): Promise<void> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM defect_types');
  if ((row?.n ?? 0) <= 1) throw new RangeError('Keep at least one defect type.');
  await db.runAsync('DELETE FROM defect_types WHERE id = ?', [id]);
}

export async function saveSettings(input: Settings): Promise<void> {
  const s = makeSettings(input);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const [key, value] of [['window-days', s.windowDays], ['lead-days', s.leadDays]] as const) {
      await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, String(value)]);
    }
  });
}

async function wipe(txn: SQLite.SQLiteDatabase): Promise<void> {
  await txn.runAsync('DELETE FROM tickets');
  await txn.runAsync('DELETE FROM qualifications');
  await txn.runAsync('DELETE FROM welders');
  await txn.runAsync('DELETE FROM projects');
  await txn.runAsync('DELETE FROM defect_types');
}

/** Replaces everything with an already-validated dataset in one transaction; nothing changes if any row fails. */
export async function replaceAll(input: Dataset): Promise<void> {
  const data = validateDataset(input);
  const db = await getDB();
  const now = stamp();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.execAsync('PRAGMA defer_foreign_keys = ON');
    await wipe(txn);
    for (const w of data.welders) await txn.runAsync(WELDER_SQL, welderParams(w, now));
    for (const q of data.qualifications) await txn.runAsync(QUAL_SQL, qualParams(q, now));
    for (const p of data.projects) await txn.runAsync(PROJECT_SQL, projectParams(p, now));
    for (const [i, d] of data.defectTypes.entries()) await txn.runAsync(DEFECT_SQL, [d.id, d.label, i]);
    for (const t of data.tickets) await txn.runAsync(TICKET_SQL, ticketParams(t));
    for (const [key, value] of [['window-days', data.settings.windowDays], ['lead-days', data.settings.leadDays]] as const) {
      await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, String(value)]);
    }
  });
}

/** Removes every record and restores the starter defect list and default settings. Callers must confirm with the user first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.execAsync('PRAGMA defer_foreign_keys = ON');
    await wipe(txn);
    for (const [i, d] of STARTER_DEFECTS.entries()) await txn.runAsync(DEFECT_SQL, [d.id, d.label, i]);
    await txn.runAsync("DELETE FROM preferences WHERE key IN ('window-days', 'lead-days')");
  });
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, value]);
}
