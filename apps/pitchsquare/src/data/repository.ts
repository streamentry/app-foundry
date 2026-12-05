import * as SQLite from 'expo-sqlite';
import type { Backup } from '../domain/backup';
import {
  DEFAULT_SETTINGS, makeJob, makeLine, makePlane, makePriceItem, makeSettings,
  type Job, type JobLine, type Measure, type Plane, type PriceItem, type PriceUnit, type Settings,
} from '../domain/model';
import type { UnitSystem } from '../domain/units';

type JobRow = {
  id: string; client: string; address: string; job_date: string; units: UnitSystem; waste_bp: number; bundles_tenths: number;
  tax_bp: number; valid_days: number; notes: string; eaves_t: number; rakes_t: number; ridges_t: number; hips_t: number; valleys_t: number;
};
type PlaneRow = { id: string; job_id: string; name: string; length_t: number; width_t: number; rise: number; position: number };
type LineRow = {
  id: string; job_id: string; name: string; unit: PriceUnit; measure: Measure; unit_price_cents: number | null;
  qty_centi: number | null; position: number;
};
type ItemRow = { id: string; name: string; unit: PriceUnit; measure: Measure; price_cents: number | null; position: number };

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('pitchsquare.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY NOT NULL,
      client TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      job_date TEXT NOT NULL,
      units TEXT NOT NULL CHECK (units IN ('imperial', 'metric')),
      waste_bp INTEGER NOT NULL CHECK (waste_bp BETWEEN 0 AND 5000),
      bundles_tenths INTEGER NOT NULL CHECK (bundles_tenths BETWEEN 10 AND 100),
      tax_bp INTEGER NOT NULL CHECK (tax_bp BETWEEN 0 AND 10000),
      valid_days INTEGER NOT NULL CHECK (valid_days BETWEEN 1 AND 365),
      notes TEXT NOT NULL DEFAULT '',
      eaves_t INTEGER NOT NULL DEFAULT 0,
      rakes_t INTEGER NOT NULL DEFAULT 0,
      ridges_t INTEGER NOT NULL DEFAULT 0,
      hips_t INTEGER NOT NULL DEFAULT 0,
      valleys_t INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS planes (
      id TEXT PRIMARY KEY NOT NULL,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      length_t INTEGER NOT NULL CHECK (length_t > 0),
      width_t INTEGER NOT NULL CHECK (width_t > 0),
      rise INTEGER NOT NULL CHECK (rise BETWEEN 0 AND 24),
      position INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS planes_by_job ON planes(job_id, position);
    CREATE TABLE IF NOT EXISTS lines (
      id TEXT PRIMARY KEY NOT NULL,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      unit TEXT NOT NULL,
      measure TEXT NOT NULL,
      unit_price_cents INTEGER,
      qty_centi INTEGER,
      position INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS lines_by_job ON lines(job_id, position);
    CREATE TABLE IF NOT EXISTS price_items (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      unit TEXT NOT NULL,
      measure TEXT NOT NULL,
      price_cents INTEGER,
      position INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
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

const toJob = (r: JobRow): Job => makeJob({
  id: r.id, client: r.client, address: r.address, date: r.job_date, units: r.units, wasteBp: r.waste_bp, bundlesTenths: r.bundles_tenths,
  taxBp: r.tax_bp, validDays: r.valid_days, notes: r.notes, eavesT: r.eaves_t, rakesT: r.rakes_t, ridgesT: r.ridges_t, hipsT: r.hips_t,
  valleysT: r.valleys_t,
});
const toPlane = (r: PlaneRow): Plane => makePlane({
  id: r.id, jobId: r.job_id, name: r.name, lengthT: r.length_t, widthT: r.width_t, rise: r.rise, position: r.position,
});
const toLine = (r: LineRow): JobLine => makeLine({
  id: r.id, jobId: r.job_id, name: r.name, unit: r.unit, measure: r.measure, unitPriceCents: r.unit_price_cents, qtyCenti: r.qty_centi,
  position: r.position,
});
const toItem = (r: ItemRow): PriceItem => makePriceItem({
  id: r.id, name: r.name, unit: r.unit, measure: r.measure, priceCents: r.price_cents, position: r.position,
});

const JOB_INSERT = `INSERT INTO jobs (id, client, address, job_date, units, waste_bp, bundles_tenths, tax_bp, valid_days, notes,
  eaves_t, rakes_t, ridges_t, hips_t, valleys_t, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const jobParams = (j: Job, now: string) => [
  j.id, j.client, j.address, j.date, j.units, j.wasteBp, j.bundlesTenths, j.taxBp, j.validDays, j.notes,
  j.eavesT, j.rakesT, j.ridgesT, j.hipsT, j.valleysT, now, now,
];
const PLANE_INSERT = 'INSERT INTO planes (id, job_id, name, length_t, width_t, rise, position, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';
const planeParams = (p: Plane, now: string) => [p.id, p.jobId, p.name, p.lengthT, p.widthT, p.rise, p.position, now];
const LINE_INSERT = 'INSERT INTO lines (id, job_id, name, unit, measure, unit_price_cents, qty_centi, position, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
const lineParams = (l: JobLine, now: string) => [l.id, l.jobId, l.name, l.unit, l.measure, l.unitPriceCents, l.qtyCenti, l.position, now];
const ITEM_INSERT = 'INSERT INTO price_items (id, name, unit, measure, price_cents, position, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)';
const itemParams = (i: PriceItem, now: string) => [i.id, i.name, i.unit, i.measure, i.priceCents, i.position, now];

export async function listJobs(): Promise<Job[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<JobRow>(`SELECT id, client, address, job_date, units, waste_bp, bundles_tenths, tax_bp, valid_days,
    notes, eaves_t, rakes_t, ridges_t, hips_t, valleys_t FROM jobs ORDER BY job_date DESC, created_at DESC`);
  return rows.map(toJob);
}

export async function listPlanes(): Promise<Plane[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<PlaneRow>('SELECT id, job_id, name, length_t, width_t, rise, position FROM planes ORDER BY position ASC');
  return rows.map(toPlane);
}

export async function listLines(): Promise<JobLine[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<LineRow>('SELECT id, job_id, name, unit, measure, unit_price_cents, qty_centi, position FROM lines ORDER BY position ASC');
  return rows.map(toLine);
}

export async function listPriceItems(): Promise<PriceItem[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ItemRow>('SELECT id, name, unit, measure, price_cents, position FROM price_items ORDER BY position ASC');
  return rows.map(toItem);
}

export async function saveJob(input: Job): Promise<void> {
  const j = makeJob(input);
  const db = await getDB();
  const now = new Date().toISOString();
  await db.runAsync(
    `${JOB_INSERT} ON CONFLICT(id) DO UPDATE SET client=excluded.client, address=excluded.address, job_date=excluded.job_date,
      units=excluded.units, waste_bp=excluded.waste_bp, bundles_tenths=excluded.bundles_tenths, tax_bp=excluded.tax_bp,
      valid_days=excluded.valid_days, notes=excluded.notes, eaves_t=excluded.eaves_t, rakes_t=excluded.rakes_t,
      ridges_t=excluded.ridges_t, hips_t=excluded.hips_t, valleys_t=excluded.valleys_t, updated_at=excluded.updated_at`,
    jobParams(j, now),
  );
}

/** Deletes a job and, via cascade, its planes and estimate lines. Callers must confirm with the user first. */
export async function deleteJob(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM jobs WHERE id = ?', [id]);
}

export async function savePlane(input: Plane): Promise<void> {
  const p = makePlane(input);
  const db = await getDB();
  await db.runAsync(
    `${PLANE_INSERT} ON CONFLICT(id) DO UPDATE SET name=excluded.name, length_t=excluded.length_t, width_t=excluded.width_t,
      rise=excluded.rise, updated_at=excluded.updated_at`,
    planeParams(p, new Date().toISOString()),
  );
}

export async function deletePlane(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM planes WHERE id = ?', [id]);
}

export async function saveLine(input: JobLine): Promise<void> {
  const l = makeLine(input);
  const db = await getDB();
  await db.runAsync(
    `${LINE_INSERT} ON CONFLICT(id) DO UPDATE SET name=excluded.name, unit=excluded.unit, measure=excluded.measure,
      unit_price_cents=excluded.unit_price_cents, qty_centi=excluded.qty_centi, updated_at=excluded.updated_at`,
    lineParams(l, new Date().toISOString()),
  );
}

export async function deleteLine(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM lines WHERE id = ?', [id]);
}

export async function savePriceItems(inputs: readonly PriceItem[]): Promise<void> {
  const items = inputs.map(makePriceItem);
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const i of items) {
      await txn.runAsync(
        `${ITEM_INSERT} ON CONFLICT(id) DO UPDATE SET name=excluded.name, unit=excluded.unit, measure=excluded.measure,
          price_cents=excluded.price_cents, updated_at=excluded.updated_at`,
        itemParams(i, now),
      );
    }
  });
}

export async function deletePriceItem(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM price_items WHERE id = ?', [id]);
}

/** Reads the saved defaults. Unreadable or invalid stored settings fall back to the built-in defaults. */
export async function getSettings(): Promise<Settings> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', ['settings']);
  if (!row) return DEFAULT_SETTINGS;
  try {
    return makeSettings({ ...DEFAULT_SETTINGS, ...(JSON.parse(row.value) as Partial<Settings>) });
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(input: Settings): Promise<void> {
  const s = makeSettings(input);
  const db = await getDB();
  await db.runAsync(
    'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    ['settings', JSON.stringify(s)],
  );
}

async function clearAll(txn: SQLite.SQLiteDatabase): Promise<void> {
  await txn.runAsync('DELETE FROM lines');
  await txn.runAsync('DELETE FROM planes');
  await txn.runAsync('DELETE FROM jobs');
  await txn.runAsync('DELETE FROM price_items');
  await txn.runAsync('DELETE FROM preferences');
}

/** Replaces all data with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearAll(txn);
    for (const j of backup.jobs) await txn.runAsync(JOB_INSERT, jobParams(j, now));
    for (const p of backup.planes) await txn.runAsync(PLANE_INSERT, planeParams(p, now));
    for (const l of backup.lines) await txn.runAsync(LINE_INSERT, lineParams(l, now));
    for (const i of backup.priceItems) await txn.runAsync(ITEM_INSERT, itemParams(i, now));
    await txn.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?)', ['settings', JSON.stringify(backup.settings)]);
  });
}

/** Removes every job, plane, line, price item and saved default. Callers must confirm with the user first. */
export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => { await clearAll(txn); });
}
