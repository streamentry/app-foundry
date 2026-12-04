import * as SQLite from 'expo-sqlite';
import {
  checkMeter, makeCheckItem, makeEntry, makeEquipment, makeReading, makeServiceItem, makeVessel, meterPoints,
  type Backup, type ChecklistItem, type DateKey, type DoneBy, type EquipmentItem, type EquipmentKind, type MeterReading,
  type Records, type ServiceEntry, type ServiceItem, type ServiceKind, type Vessel, type VesselType,
} from '../domain';

type VesselRow = { id: string; name: string; type: VesselType; registration: string; notes: string; checklist_started: string };
type ReadingRow = { id: string; vessel_id: string; date: string; tenths: number; meter_reset: number };
type ItemRow = { id: string; vessel_id: string; kind: ServiceKind; label: string; interval_months: number | null; interval_hours: number | null; notes: string };
type EntryRow = { id: string; item_id: string; date: string; tenths: number | null; meter_reset: number; done_by: DoneBy; cost_minor: number | null; note: string };
type EquipmentRow = { id: string; vessel_id: string; kind: EquipmentKind; label: string; expires: string; notes: string };
type CheckRow = { id: string; vessel_id: string; text: string; position: number; done_on: string | null };

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS vessels (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL, registration TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '', checklist_started TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS readings (
    id TEXT PRIMARY KEY NOT NULL, vessel_id TEXT NOT NULL REFERENCES vessels(id) ON DELETE CASCADE,
    date TEXT NOT NULL, tenths INTEGER NOT NULL, meter_reset INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS service_items (
    id TEXT PRIMARY KEY NOT NULL, vessel_id TEXT NOT NULL REFERENCES vessels(id) ON DELETE CASCADE,
    kind TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', interval_months INTEGER, interval_hours INTEGER,
    notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY NOT NULL, item_id TEXT NOT NULL REFERENCES service_items(id) ON DELETE CASCADE,
    date TEXT NOT NULL, tenths INTEGER, meter_reset INTEGER NOT NULL DEFAULT 0, done_by TEXT NOT NULL,
    cost_minor INTEGER, note TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS equipment (
    id TEXT PRIMARY KEY NOT NULL, vessel_id TEXT NOT NULL REFERENCES vessels(id) ON DELETE CASCADE,
    kind TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', expires TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS checklist (
    id TEXT PRIMARY KEY NOT NULL, vessel_id TEXT NOT NULL REFERENCES vessels(id) ON DELETE CASCADE,
    text TEXT NOT NULL, position INTEGER NOT NULL, done_on TEXT
  );
  CREATE INDEX IF NOT EXISTS readings_by_vessel ON readings(vessel_id, date);
  CREATE INDEX IF NOT EXISTS items_by_vessel ON service_items(vessel_id);
  CREATE INDEX IF NOT EXISTS entries_by_item ON entries(item_id, date);
  CREATE INDEX IF NOT EXISTS equipment_by_vessel ON equipment(vessel_id, expires);
  CREATE INDEX IF NOT EXISTS checklist_by_vessel ON checklist(vessel_id, position);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('hullledger.db');
  await db.execAsync(SCHEMA);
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

const toVessel = (r: VesselRow): Vessel => makeVessel({
  id: r.id, name: r.name, type: r.type, registration: r.registration, notes: r.notes, checklistStarted: r.checklist_started,
});
const toReading = (r: ReadingRow): MeterReading => makeReading({
  id: r.id, vesselId: r.vessel_id, date: r.date, tenths: r.tenths, meterReset: r.meter_reset === 1,
});
const toItem = (r: ItemRow): ServiceItem => makeServiceItem({
  id: r.id, vesselId: r.vessel_id, kind: r.kind, label: r.label, intervalMonths: r.interval_months, intervalHours: r.interval_hours, notes: r.notes,
});
const toEntry = (r: EntryRow): ServiceEntry => makeEntry({
  id: r.id, itemId: r.item_id, date: r.date, tenths: r.tenths, meterReset: r.meter_reset === 1, doneBy: r.done_by, costMinor: r.cost_minor, note: r.note,
});
const toEquipment = (r: EquipmentRow): EquipmentItem => makeEquipment({
  id: r.id, vesselId: r.vessel_id, kind: r.kind, label: r.label, expires: r.expires, notes: r.notes,
});
const toCheck = (r: CheckRow): ChecklistItem => makeCheckItem({
  id: r.id, vesselId: r.vessel_id, text: r.text, position: r.position, doneOn: r.done_on,
});

export async function loadAll(): Promise<Records> {
  const db = await getDB();
  const [vessels, readings, items, entries, equipment, checklist] = await Promise.all([
    db.getAllAsync<VesselRow>('SELECT id, name, type, registration, notes, checklist_started FROM vessels ORDER BY created_at ASC'),
    db.getAllAsync<ReadingRow>('SELECT id, vessel_id, date, tenths, meter_reset FROM readings ORDER BY date ASC'),
    db.getAllAsync<ItemRow>('SELECT id, vessel_id, kind, label, interval_months, interval_hours, notes FROM service_items ORDER BY created_at ASC'),
    db.getAllAsync<EntryRow>('SELECT id, item_id, date, tenths, meter_reset, done_by, cost_minor, note FROM entries ORDER BY date DESC'),
    db.getAllAsync<EquipmentRow>('SELECT id, vessel_id, kind, label, expires, notes FROM equipment ORDER BY expires ASC'),
    db.getAllAsync<CheckRow>('SELECT id, vessel_id, text, position, done_on FROM checklist ORDER BY position ASC'),
  ]);
  return {
    vessels: vessels.map(toVessel),
    readings: readings.map(toReading),
    items: items.map(toItem),
    entries: entries.map(toEntry),
    equipment: equipment.map(toEquipment),
    checklist: checklist.map(toCheck),
  };
}

export async function saveVessel(vessel: Vessel): Promise<void> {
  const v = makeVessel(vessel);
  const db = await getDB();
  const now = stamp();
  await db.runAsync(
    `INSERT INTO vessels (id, name, type, registration, notes, checklist_started, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, type=excluded.type, registration=excluded.registration,
       notes=excluded.notes, checklist_started=excluded.checklist_started, updated_at=excluded.updated_at`,
    [v.id, v.name, v.type, v.registration, v.notes, v.checklistStarted, now, now],
  );
}

/** Deletes a vessel and, by cascade, every record attached to it. Callers must confirm with the owner first. */
export async function deleteVessel(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM vessels WHERE id = ?', [id]);
}

/** Re-checks the meter inside the write transaction so a stale screen can never save hours going backwards. */
async function guardMeter(
  txn: SQLite.SQLiteDatabase,
  vesselId: string,
  candidate: { id: string; date: DateKey; tenths: number; reset: boolean },
  source: 'reading' | 'service',
): Promise<void> {
  const [readings, items, entries] = await Promise.all([
    txn.getAllAsync<ReadingRow>('SELECT id, vessel_id, date, tenths, meter_reset FROM readings WHERE vessel_id = ?', [vesselId]),
    txn.getAllAsync<ItemRow>('SELECT id, vessel_id, kind, label, interval_months, interval_hours, notes FROM service_items WHERE vessel_id = ?', [vesselId]),
    txn.getAllAsync<EntryRow>(
      `SELECT e.id, e.item_id, e.date, e.tenths, e.meter_reset, e.done_by, e.cost_minor, e.note
       FROM entries e JOIN service_items i ON i.id = e.item_id WHERE i.vessel_id = ? AND e.tenths IS NOT NULL`,
      [vesselId],
    ),
  ]);
  const points = meterPoints(vesselId, readings.map(toReading), entries.map(toEntry), items.map(toItem));
  const result = checkMeter(points, candidate, source);
  if (!result.ok) {
    throw new RangeError(result.kind === 'below-earlier'
      ? 'Those hours are lower than an earlier reading. Confirm a meter reset to save them.'
      : 'Those hours are higher than a later reading. Check the date and hours.');
  }
}

export async function saveReading(reading: MeterReading): Promise<void> {
  const r = makeReading(reading);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await guardMeter(txn, r.vesselId, { id: r.id, date: r.date, tenths: r.tenths, reset: r.meterReset }, 'reading');
    await txn.runAsync(
      `INSERT INTO readings (id, vessel_id, date, tenths, meter_reset, updated_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET date=excluded.date, tenths=excluded.tenths, meter_reset=excluded.meter_reset, updated_at=excluded.updated_at`,
      [r.id, r.vesselId, r.date, r.tenths, r.meterReset ? 1 : 0, stamp()],
    );
  });
}

export async function deleteReading(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM readings WHERE id = ?', [id]);
}

export async function saveServiceItem(item: ServiceItem): Promise<void> {
  const i = makeServiceItem(item);
  const db = await getDB();
  const now = stamp();
  await db.runAsync(
    `INSERT INTO service_items (id, vessel_id, kind, label, interval_months, interval_hours, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, label=excluded.label, interval_months=excluded.interval_months,
       interval_hours=excluded.interval_hours, notes=excluded.notes, updated_at=excluded.updated_at`,
    [i.id, i.vesselId, i.kind, i.label, i.intervalMonths, i.intervalHours, i.notes, now, now],
  );
}

/** Deletes a service item and its log. Callers must confirm with the owner first. */
export async function deleteServiceItem(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM service_items WHERE id = ?', [id]);
}

export async function saveEntry(entry: ServiceEntry, vesselId: string): Promise<void> {
  const e = makeEntry(entry);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const owner = await txn.getFirstAsync<{ vessel_id: string }>('SELECT vessel_id FROM service_items WHERE id = ?', [e.itemId]);
    if (!owner || owner.vessel_id !== vesselId) throw new RangeError('This service item is no longer in your records.');
    if (e.tenths !== null) await guardMeter(txn, vesselId, { id: e.id, date: e.date, tenths: e.tenths, reset: e.meterReset }, 'service');
    await txn.runAsync(
      `INSERT INTO entries (id, item_id, date, tenths, meter_reset, done_by, cost_minor, note, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET date=excluded.date, tenths=excluded.tenths, meter_reset=excluded.meter_reset,
         done_by=excluded.done_by, cost_minor=excluded.cost_minor, note=excluded.note, updated_at=excluded.updated_at`,
      [e.id, e.itemId, e.date, e.tenths, e.meterReset ? 1 : 0, e.doneBy, e.costMinor, e.note, stamp()],
    );
  });
}

export async function deleteEntry(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM entries WHERE id = ?', [id]);
}

export async function saveEquipment(item: EquipmentItem): Promise<void> {
  const q = makeEquipment(item);
  const db = await getDB();
  const now = stamp();
  await db.runAsync(
    `INSERT INTO equipment (id, vessel_id, kind, label, expires, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, label=excluded.label, expires=excluded.expires, notes=excluded.notes, updated_at=excluded.updated_at`,
    [q.id, q.vesselId, q.kind, q.label, q.expires, q.notes, now, now],
  );
}

export async function deleteEquipment(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM equipment WHERE id = ?', [id]);
}

/** Upserts several list items at once (add, tick, reorder) in one transaction. */
export async function saveCheckItems(items: readonly ChecklistItem[]): Promise<void> {
  const valid = items.map(makeCheckItem);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const c of valid) {
      await txn.runAsync(
        `INSERT INTO checklist (id, vessel_id, text, position, done_on) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET text=excluded.text, position=excluded.position, done_on=excluded.done_on`,
        [c.id, c.vesselId, c.text, c.position, c.doneOn],
      );
    }
  });
}

export async function deleteCheckItem(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM checklist WHERE id = ?', [id]);
}

/** Starts a new season: clears every tick and records the start date. Callers must confirm first. */
export async function resetChecklist(vesselId: string, today: DateKey): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('UPDATE checklist SET done_on = NULL WHERE vessel_id = ?', [vesselId]);
    await txn.runAsync('UPDATE vessels SET checklist_started = ?, updated_at = ? WHERE id = ?', [today, stamp(), vesselId]);
  });
}

async function clearRecords(txn: SQLite.SQLiteDatabase): Promise<void> {
  for (const table of ['entries', 'readings', 'service_items', 'equipment', 'checklist', 'vessels']) {
    await txn.runAsync(`DELETE FROM ${table}`);
  }
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = stamp();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearRecords(txn);
    for (const v of backup.vessels) {
      await txn.runAsync('INSERT INTO vessels (id, name, type, registration, notes, checklist_started, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [v.id, v.name, v.type, v.registration, v.notes, v.checklistStarted, now, now]);
    }
    for (const r of backup.readings) {
      await txn.runAsync('INSERT INTO readings (id, vessel_id, date, tenths, meter_reset, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        [r.id, r.vesselId, r.date, r.tenths, r.meterReset ? 1 : 0, now]);
    }
    for (const i of backup.items) {
      await txn.runAsync('INSERT INTO service_items (id, vessel_id, kind, label, interval_months, interval_hours, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [i.id, i.vesselId, i.kind, i.label, i.intervalMonths, i.intervalHours, i.notes, now, now]);
    }
    for (const e of backup.entries) {
      await txn.runAsync('INSERT INTO entries (id, item_id, date, tenths, meter_reset, done_by, cost_minor, note, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [e.id, e.itemId, e.date, e.tenths, e.meterReset ? 1 : 0, e.doneBy, e.costMinor, e.note, now]);
    }
    for (const q of backup.equipment) {
      await txn.runAsync('INSERT INTO equipment (id, vessel_id, kind, label, expires, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [q.id, q.vesselId, q.kind, q.label, q.expires, q.notes, now, now]);
    }
    for (const c of backup.checklist) {
      await txn.runAsync('INSERT INTO checklist (id, vessel_id, text, position, done_on) VALUES (?, ?, ?, ?, ?)',
        [c.id, c.vesselId, c.text, c.position, c.doneOn]);
    }
  });
}

/** Removes every record. Callers must confirm with the owner first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(clearRecords);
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
