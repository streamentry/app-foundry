import * as SQLite from 'expo-sqlite';
import {
  makeComponent, makeEntry, makeReading, makeRig,
  type ComponentKind, type DistanceUnit, type HourMeter, type Meter, type MeterReading, type Performer, type Rig,
  type RigComponent, type RigKind, type ServiceEntry,
} from '../domain/rig';
import { makeChecklistItem, type Backup, type ChecklistItem, type RecordSet, type Season } from '../domain/records';

type RigRow = { id: string; name: string; kind: RigKind; distance_unit: DistanceUnit; notes: string };
type ComponentRow = {
  id: string; rig_id: string; name: string; kind: ComponentKind; interval_months: number | null; interval_distance: number | null;
  interval_hours: number | null; hour_meter: HourMeter; manual_ref: string; notes: string;
};
type EntryRow = {
  id: string; component_id: string; date: string; odometer: number | null; hours: number | null; performer: Performer;
  shop: string; cost_minor: number | null; manual_ref: string; note: string;
};
type ReadingRow = { id: string; rig_id: string; meter: Meter; date: string; value: number };
type ChecklistRow = { id: string; rig_id: string; season: Season; text: string; done: number; position: number };

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('rigatlas.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS rigs (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      distance_unit TEXT NOT NULL CHECK (distance_unit IN ('mi', 'km')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS components (
      id TEXT PRIMARY KEY NOT NULL,
      rig_id TEXT NOT NULL REFERENCES rigs(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      interval_months INTEGER,
      interval_distance INTEGER,
      interval_hours INTEGER,
      hour_meter TEXT NOT NULL CHECK (hour_meter IN ('generator', 'engine')),
      manual_ref TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS components_by_rig ON components(rig_id, created_at);
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY NOT NULL,
      component_id TEXT NOT NULL REFERENCES components(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      odometer INTEGER,
      hours INTEGER,
      performer TEXT NOT NULL,
      shop TEXT NOT NULL DEFAULT '',
      cost_minor INTEGER,
      manual_ref TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS entries_by_component ON entries(component_id, date);
    CREATE TABLE IF NOT EXISTS readings (
      id TEXT PRIMARY KEY NOT NULL,
      rig_id TEXT NOT NULL REFERENCES rigs(id) ON DELETE CASCADE,
      meter TEXT NOT NULL CHECK (meter IN ('odometer', 'generator', 'engine')),
      date TEXT NOT NULL,
      value INTEGER NOT NULL CHECK (value >= 0),
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS readings_by_rig ON readings(rig_id, meter, date);
    CREATE TABLE IF NOT EXISTS checklist_items (
      id TEXT PRIMARY KEY NOT NULL,
      rig_id TEXT NOT NULL REFERENCES rigs(id) ON DELETE CASCADE,
      season TEXT NOT NULL CHECK (season IN ('dewinterize', 'winterize')),
      text TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      position INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS checklist_by_rig ON checklist_items(rig_id, season, position);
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

const toRig = (r: RigRow): Rig => makeRig({ id: r.id, name: r.name, kind: r.kind, distanceUnit: r.distance_unit, notes: r.notes });

const toComponent = (r: ComponentRow): RigComponent => makeComponent({
  id: r.id, rigId: r.rig_id, name: r.name, kind: r.kind, intervalMonths: r.interval_months, intervalDistance: r.interval_distance,
  intervalHours: r.interval_hours, hourMeter: r.hour_meter, manualRef: r.manual_ref, notes: r.notes,
});

const toEntry = (r: EntryRow): ServiceEntry => makeEntry({
  id: r.id, componentId: r.component_id, date: r.date, odometer: r.odometer, hours: r.hours, performer: r.performer,
  shop: r.shop, costMinor: r.cost_minor, manualRef: r.manual_ref, note: r.note,
});

const toReading = (r: ReadingRow): MeterReading => makeReading({ id: r.id, rigId: r.rig_id, meter: r.meter, date: r.date, value: r.value });

const toChecklist = (r: ChecklistRow): ChecklistItem => makeChecklistItem({
  id: r.id, rigId: r.rig_id, season: r.season, text: r.text, done: r.done === 1, position: r.position,
});

/** Loads every record. Rows are validated through the domain constructors on the way out. */
export async function loadAll(): Promise<RecordSet> {
  const db = await getDB();
  const [rigs, components, entries, readings, checklist] = await Promise.all([
    db.getAllAsync<RigRow>('SELECT id, name, kind, distance_unit, notes FROM rigs ORDER BY created_at ASC, id ASC'),
    db.getAllAsync<ComponentRow>(`SELECT id, rig_id, name, kind, interval_months, interval_distance, interval_hours, hour_meter, manual_ref, notes
      FROM components ORDER BY created_at ASC, id ASC`),
    db.getAllAsync<EntryRow>('SELECT id, component_id, date, odometer, hours, performer, shop, cost_minor, manual_ref, note FROM entries ORDER BY date DESC'),
    db.getAllAsync<ReadingRow>('SELECT id, rig_id, meter, date, value FROM readings ORDER BY date ASC'),
    db.getAllAsync<ChecklistRow>('SELECT id, rig_id, season, text, done, position FROM checklist_items ORDER BY position ASC'),
  ]);
  return {
    rigs: rigs.map(toRig),
    components: components.map(toComponent),
    entries: entries.map(toEntry),
    readings: readings.map(toReading),
    checklist: checklist.map(toChecklist),
  };
}

type Runner = Pick<SQLite.SQLiteDatabase, 'runAsync'>;

async function insertRig(db: Runner, r: Rig, now: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO rigs (id, name, kind, distance_unit, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, kind=excluded.kind, distance_unit=excluded.distance_unit,
       notes=excluded.notes, updated_at=excluded.updated_at`,
    [r.id, r.name, r.kind, r.distanceUnit, r.notes, now, now],
  );
}

async function insertComponent(db: Runner, c: RigComponent, now: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO components (id, rig_id, name, kind, interval_months, interval_distance, interval_hours, hour_meter, manual_ref, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, kind=excluded.kind, interval_months=excluded.interval_months,
       interval_distance=excluded.interval_distance, interval_hours=excluded.interval_hours, hour_meter=excluded.hour_meter,
       manual_ref=excluded.manual_ref, notes=excluded.notes, updated_at=excluded.updated_at`,
    [c.id, c.rigId, c.name, c.kind, c.intervalMonths, c.intervalDistance, c.intervalHours, c.hourMeter, c.manualRef, c.notes, now, now],
  );
}

async function insertEntry(db: Runner, e: ServiceEntry, now: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO entries (id, component_id, date, odometer, hours, performer, shop, cost_minor, manual_ref, note, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET date=excluded.date, odometer=excluded.odometer, hours=excluded.hours, performer=excluded.performer,
       shop=excluded.shop, cost_minor=excluded.cost_minor, manual_ref=excluded.manual_ref, note=excluded.note, updated_at=excluded.updated_at`,
    [e.id, e.componentId, e.date, e.odometer, e.hours, e.performer, e.shop, e.costMinor, e.manualRef, e.note, now],
  );
}

async function insertReading(db: Runner, r: MeterReading, now: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO readings (id, rig_id, meter, date, value, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET date=excluded.date, value=excluded.value, updated_at=excluded.updated_at`,
    [r.id, r.rigId, r.meter, r.date, r.value, now],
  );
}

async function insertChecklistItem(db: Runner, i: ChecklistItem, now: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO checklist_items (id, rig_id, season, text, done, position, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET text=excluded.text, done=excluded.done, position=excluded.position, updated_at=excluded.updated_at`,
    [i.id, i.rigId, i.season, i.text, i.done ? 1 : 0, i.position, now],
  );
}

export async function saveRig(rig: Rig): Promise<void> {
  await insertRig(await getDB(), makeRig(rig), new Date().toISOString());
}

export async function saveComponent(component: RigComponent): Promise<void> {
  await insertComponent(await getDB(), makeComponent(component), new Date().toISOString());
}

export async function saveEntry(entry: ServiceEntry): Promise<void> {
  await insertEntry(await getDB(), makeEntry(entry), new Date().toISOString());
}

export async function saveReading(reading: MeterReading): Promise<void> {
  await insertReading(await getDB(), makeReading(reading), new Date().toISOString());
}

export async function saveChecklistItems(items: readonly ChecklistItem[]): Promise<void> {
  const valid = items.map(makeChecklistItem);
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const i of valid) await insertChecklistItem(txn, i, now);
  });
}

/** Deletes a rig and, via cascade, its components, services, meter readings and checklists. Confirm first. */
export async function deleteRig(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM rigs WHERE id = ?', [id]);
}

/** Deletes a component and its service history. Confirm first. */
export async function deleteComponent(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM components WHERE id = ?', [id]);
}

export async function deleteEntry(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM entries WHERE id = ?', [id]);
}

export async function deleteReading(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM readings WHERE id = ?', [id]);
}

export async function deleteChecklistItem(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM checklist_items WHERE id = ?', [id]);
}

/** Clears every tick on one rig's checklist for the next season. Confirm first. */
export async function resetChecklist(rigId: string, season: Season): Promise<void> {
  await (await getDB()).runAsync('UPDATE checklist_items SET done = 0, updated_at = ? WHERE rig_id = ? AND season = ?', [new Date().toISOString(), rigId, season]);
}

async function clearAll(db: Runner): Promise<void> {
  await db.runAsync('DELETE FROM checklist_items');
  await db.runAsync('DELETE FROM readings');
  await db.runAsync('DELETE FROM entries');
  await db.runAsync('DELETE FROM components');
  await db.runAsync('DELETE FROM rigs');
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearAll(txn);
    for (const r of backup.rigs) await insertRig(txn, r, now);
    for (const c of backup.components) await insertComponent(txn, c, now);
    for (const e of backup.entries) await insertEntry(txn, e, now);
    for (const m of backup.readings) await insertReading(txn, m, now);
    for (const i of backup.checklist) await insertChecklistItem(txn, i, now);
  });
}

/** Removes every record (preferences such as the cached plan stay). Confirm first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => { await clearAll(txn); });
}

export async function getPreference(key: string): Promise<string | null> {
  const row = await (await getDB()).getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  await (await getDB()).runAsync(
    'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [key, value],
  );
}
