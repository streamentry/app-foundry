import * as SQLite from 'expo-sqlite';
import type { Backup } from '../domain/backup';
import {
  makeEquipment, makeVisit, type AddedUnit, type Equipment, type EquipmentKind, type MeteringDevice, type Targets, type Visit,
} from '../domain/model';

type EquipmentRow = {
  id: string; site: string; name: string; make: string; model: string; serial: string; kind: EquipmentKind; refrigerant: string;
  metering: MeteringDevice; filter_size: string; location_note: string;
  sh_target: number | null; sh_tol: number | null; sc_target: number | null; sc_tol: number | null;
  split_min: number | null; split_max: number | null;
};
type VisitRow = {
  id: string; equipment_id: string; visited_on: string;
  suction_sat: number | null; suction_line: number | null; liquid_sat: number | null; liquid_line: number | null;
  return_air: number | null; supply_air: number | null; ambient: number | null;
  added_tenths: number | null; added_unit: AddedUnit; notes: string;
  sh_target: number | null; sh_tol: number | null; sc_target: number | null; sc_tol: number | null;
  split_min: number | null; split_max: number | null;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const TARGET_COLUMNS = 'sh_target INTEGER, sh_tol INTEGER, sc_target INTEGER, sc_tol INTEGER, split_min INTEGER, split_max INTEGER';

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('coilnote.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS equipment (
      id TEXT PRIMARY KEY NOT NULL,
      site TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      make TEXT NOT NULL DEFAULT '',
      model TEXT NOT NULL DEFAULT '',
      serial TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL,
      refrigerant TEXT NOT NULL DEFAULT '',
      metering TEXT NOT NULL,
      filter_size TEXT NOT NULL DEFAULT '',
      location_note TEXT NOT NULL DEFAULT '',
      ${TARGET_COLUMNS},
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS visits (
      id TEXT PRIMARY KEY NOT NULL,
      equipment_id TEXT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
      visited_on TEXT NOT NULL,
      suction_sat INTEGER, suction_line INTEGER, liquid_sat INTEGER, liquid_line INTEGER,
      return_air INTEGER, supply_air INTEGER, ambient INTEGER,
      added_tenths INTEGER,
      added_unit TEXT NOT NULL CHECK (added_unit IN ('oz', 'g')),
      notes TEXT NOT NULL DEFAULT '',
      ${TARGET_COLUMNS},
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS visits_by_equipment ON visits(equipment_id, visited_on);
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

type TargetColumns = Pick<EquipmentRow, 'sh_target' | 'sh_tol' | 'sc_target' | 'sc_tol' | 'split_min' | 'split_max'>;

const toTargets = (r: TargetColumns): Targets => ({
  superheat: r.sh_target !== null && r.sh_tol !== null ? { target: r.sh_target, tolerance: r.sh_tol } : null,
  subcooling: r.sc_target !== null && r.sc_tol !== null ? { target: r.sc_target, tolerance: r.sc_tol } : null,
  split: r.split_min !== null && r.split_max !== null ? { min: r.split_min, max: r.split_max } : null,
});

const targetParams = (t: Targets): (number | null)[] => [
  t.superheat?.target ?? null, t.superheat?.tolerance ?? null,
  t.subcooling?.target ?? null, t.subcooling?.tolerance ?? null,
  t.split?.min ?? null, t.split?.max ?? null,
];

const toEquipment = (r: EquipmentRow): Equipment => makeEquipment({
  id: r.id, site: r.site, name: r.name, make: r.make, model: r.model, serial: r.serial, kind: r.kind, refrigerant: r.refrigerant,
  metering: r.metering, filterSize: r.filter_size, locationNote: r.location_note, targets: toTargets(r),
});

const toVisit = (r: VisitRow): Visit => makeVisit({
  id: r.id, equipmentId: r.equipment_id, visitedOn: r.visited_on,
  reading: {
    suctionSat: r.suction_sat, suctionLine: r.suction_line, liquidSat: r.liquid_sat, liquidLine: r.liquid_line,
    returnAir: r.return_air, supplyAir: r.supply_air, ambient: r.ambient,
  },
  addedTenths: r.added_tenths, addedUnit: r.added_unit, notes: r.notes, targets: toTargets(r),
});

const EQUIPMENT_INSERT = `INSERT INTO equipment
  (id, site, name, make, model, serial, kind, refrigerant, metering, filter_size, location_note,
   sh_target, sh_tol, sc_target, sc_tol, split_min, split_max, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const equipmentParams = (e: Equipment, now: string): (string | number | null)[] => [
  e.id, e.site, e.name, e.make, e.model, e.serial, e.kind, e.refrigerant, e.metering, e.filterSize, e.locationNote,
  ...targetParams(e.targets), now, now,
];
const VISIT_INSERT = `INSERT INTO visits
  (id, equipment_id, visited_on, suction_sat, suction_line, liquid_sat, liquid_line, return_air, supply_air, ambient,
   added_tenths, added_unit, notes, sh_target, sh_tol, sc_target, sc_tol, split_min, split_max, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const visitParams = (v: Visit, now: string): (string | number | null)[] => [
  v.id, v.equipmentId, v.visitedOn, v.reading.suctionSat, v.reading.suctionLine, v.reading.liquidSat, v.reading.liquidLine,
  v.reading.returnAir, v.reading.supplyAir, v.reading.ambient, v.addedTenths, v.addedUnit, v.notes, ...targetParams(v.targets), now,
];

export async function listEquipment(): Promise<Equipment[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<EquipmentRow>(
    `SELECT id, site, name, make, model, serial, kind, refrigerant, metering, filter_size, location_note,
      sh_target, sh_tol, sc_target, sc_tol, split_min, split_max FROM equipment ORDER BY created_at ASC`,
  );
  return rows.map(toEquipment);
}

export async function listVisits(): Promise<Visit[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<VisitRow>(
    `SELECT id, equipment_id, visited_on, suction_sat, suction_line, liquid_sat, liquid_line, return_air, supply_air, ambient,
      added_tenths, added_unit, notes, sh_target, sh_tol, sc_target, sc_tol, split_min, split_max
      FROM visits ORDER BY visited_on DESC, id DESC`,
  );
  return rows.map(toVisit);
}

export async function saveEquipment(input: Equipment): Promise<void> {
  const e = makeEquipment(input);
  const db = await getDB();
  await db.runAsync(
    `${EQUIPMENT_INSERT} ON CONFLICT(id) DO UPDATE SET site=excluded.site, name=excluded.name, make=excluded.make,
      model=excluded.model, serial=excluded.serial, kind=excluded.kind, refrigerant=excluded.refrigerant,
      metering=excluded.metering, filter_size=excluded.filter_size, location_note=excluded.location_note,
      sh_target=excluded.sh_target, sh_tol=excluded.sh_tol, sc_target=excluded.sc_target, sc_tol=excluded.sc_tol,
      split_min=excluded.split_min, split_max=excluded.split_max, updated_at=excluded.updated_at`,
    equipmentParams(e, new Date().toISOString()),
  );
}

/** Deletes a unit and, via cascade, all its visits. Callers must confirm with the user first. */
export async function deleteEquipment(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM equipment WHERE id = ?', [id]);
}

export async function saveVisit(input: Visit): Promise<void> {
  const v = makeVisit(input);
  const db = await getDB();
  await db.runAsync(VISIT_INSERT, visitParams(v, new Date().toISOString()));
}

/** Callers must confirm with the user first. */
export async function deleteVisit(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM visits WHERE id = ?', [id]);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM visits');
    await txn.runAsync('DELETE FROM equipment');
    for (const e of backup.equipment) await txn.runAsync(EQUIPMENT_INSERT, equipmentParams(e, now));
    for (const v of backup.visits) await txn.runAsync(VISIT_INSERT, visitParams(v, now));
  });
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync(
    'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [key, value],
  );
}

/** Removes every unit and visit. Callers must confirm with the user first. Preferences are kept. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM visits');
    await txn.runAsync('DELETE FROM equipment');
  });
}
