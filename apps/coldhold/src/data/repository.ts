import type { Backup, Collections } from '../domain/backup.ts';
import { makeItem, makeTick, type ChecklistItem, type ChecklistTick, type Phase } from '../domain/checklist.ts';
import { makeActionOption, type ActionOption } from '../domain/corrective.ts';
import { CLOCK_DRIFT_MS } from '../domain/board.ts';
import type { DateKey } from '../domain/dates.ts';
import { makeReading, type Reading, type ReadingStatus } from '../domain/readings.ts';
import { makeUnit, type HoldUnit, type UnitKind } from '../domain/units.ts';
import { backupScale } from '../domain/temperature.ts';
import { getDB, restoreExactLimits, savedScale, seedActions } from './db.ts';
import { READING_COLUMNS } from './schema.ts';

type UnitRow = { id: string; name: string; kind: UnitKind; min_tenths: number | null; max_tenths: number | null; interval_hours: number };
type ReadingRow = {
  id: string; unit_id: string; taken_at: number; tenths: number; initials: string; status: ReadingStatus;
  band_min: number | null; band_max: number | null; action: string; note: string; recheck_of: string | null;
};
type ActionRow = { id: string; label: string };
type ItemRow = { id: string; name: string; phase: Phase };
type TickRow = { id: string; item_id: string; date: string; done_at: number; initials: string };

const toUnit = (r: UnitRow): HoldUnit => makeUnit({
  id: r.id, name: r.name, kind: r.kind, minTenths: r.min_tenths, maxTenths: r.max_tenths, intervalHours: r.interval_hours,
});
const toReading = (r: ReadingRow): Reading => makeReading({
  id: r.id, unitId: r.unit_id, takenAt: r.taken_at, tenths: r.tenths, initials: r.initials, status: r.status,
  bandMin: r.band_min, bandMax: r.band_max, action: r.action, note: r.note, recheckOf: r.recheck_of,
});
const toTick = (r: TickRow): ChecklistTick => makeTick({ id: r.id, itemId: r.item_id, date: r.date, doneAt: r.done_at, initials: r.initials });

const UNIT_INSERT = 'INSERT INTO units (id, name, kind, min_tenths, max_tenths, interval_hours, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';
const unitParams = (u: HoldUnit, now: number) => [u.id, u.name, u.kind, u.minTenths, u.maxTenths, u.intervalHours, now, now];
const READING_INSERT = `INSERT INTO readings (${READING_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const readingParams = (r: Reading) => [r.id, r.unitId, r.takenAt, r.tenths, r.initials, r.status, r.bandMin, r.bandMax, r.action, r.note, r.recheckOf];

// ───────────────────────── Units ─────────────────────────

export async function listUnits(): Promise<HoldUnit[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<UnitRow>('SELECT id, name, kind, min_tenths, max_tenths, interval_hours FROM units ORDER BY created_at ASC, id ASC');
  return rows.map(toUnit);
}

export async function saveUnit(unit: HoldUnit): Promise<void> {
  const u = makeUnit(unit);
  const db = await getDB();
  await db.runAsync(
    `${UNIT_INSERT} ON CONFLICT(id) DO UPDATE SET name=excluded.name, kind=excluded.kind, min_tenths=excluded.min_tenths,
      max_tenths=excluded.max_tenths, interval_hours=excluded.interval_hours, updated_at=excluded.updated_at`,
    unitParams(u, Date.now()),
  );
}

/** Saves several units in one transaction, for the starter set. */
export async function saveUnits(units: readonly HoldUnit[]): Promise<void> {
  const valid = units.map(makeUnit);
  const db = await getDB();
  const now = Date.now();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const [i, u] of valid.entries()) await txn.runAsync(UNIT_INSERT, unitParams(u, now + i));
  });
}

/** Deletes a unit and, by cascade, every reading taken on it. Callers must confirm with the user first. */
export async function deleteUnit(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM units WHERE id = ?', [id]);
}

export async function countReadings(unitId: string): Promise<number> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM readings WHERE unit_id = ?', [unitId]);
  return row?.n ?? 0;
}

// ───────────────────────── Readings (append-only) ─────────────────────────

/** Inserts a validated reading. There is deliberately no update or single-reading delete. */
export async function saveReading(reading: Reading): Promise<void> {
  const r = makeReading(reading);
  const db = await getDB();
  await db.runAsync(READING_INSERT, readingParams(r));
}

/**
 * The most recent reading for every unit, by unit id. A reading dated ahead of the clock (which was wrong then) counts
 * only when there is no other, or when it is out of range and nobody rechecked it: a problem is never hidden.
 */
export async function latestReadings(now = Date.now()): Promise<Map<string, Reading>> {
  const db = await getDB();
  // One index lookup per unit. Sorting on an expression here would read every reading for every reading.
  const newest = (where: string) => `(SELECT r.id FROM readings r WHERE r.unit_id = units.id ${where} ORDER BY r.taken_at DESC, r.id DESC LIMIT 1)`;
  const current = "AND (r.taken_at <= ? OR (r.status <> 'ok' AND NOT EXISTS (SELECT 1 FROM readings c WHERE c.recheck_of = r.id)))";
  const rows = await db.getAllAsync<ReadingRow>(
    `SELECT ${READING_COLUMNS} FROM readings WHERE id IN (SELECT COALESCE(${newest(current)}, ${newest('')}) FROM units)`,
    [now + CLOCK_DRIFT_MS],
  );
  return new Map(rows.map((r) => [r.unit_id, toReading(r)]));
}

/** Every reading with startMs <= taken_at < endMs, newest first; the range is the only bound unless a limit is given. */
export async function readingsBetween(startMs: number, endMs: number, limit = -1): Promise<Reading[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ReadingRow>(
    `SELECT ${READING_COLUMNS} FROM readings WHERE taken_at >= ? AND taken_at < ? ORDER BY taken_at DESC, id DESC LIMIT ?`,
    [startMs, endMs, limit],
  );
  return rows.map(toReading);
}

/** Readings outside the range that belong to one inside it: the recheck of an out-of-range reading, or what a recheck rechecks. */
export async function linkedReadings(startMs: number, endMs: number): Promise<Reading[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ReadingRow>(
    `WITH inside AS (SELECT id, recheck_of FROM readings WHERE taken_at >= ? AND taken_at < ?)
     SELECT ${READING_COLUMNS} FROM readings WHERE (taken_at < ? OR taken_at >= ?)
       AND (recheck_of IN (SELECT id FROM inside) OR id IN (SELECT recheck_of FROM inside WHERE recheck_of IS NOT NULL))`,
    [startMs, endMs, startMs, endMs],
  );
  return rows.map(toReading);
}

/** Readings of one unit since a moment, newest first. */
export async function unitReadings(unitId: string, sinceMs: number, limit = 2000): Promise<Reading[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ReadingRow>(
    `SELECT ${READING_COLUMNS} FROM readings WHERE unit_id = ? AND taken_at >= ? ORDER BY taken_at DESC, id DESC LIMIT ?`,
    [unitId, sinceMs, limit],
  );
  return rows.map(toReading);
}

/** The people who recorded lately, most recent first, for one-tap initials on a shared device. */
export async function recentInitials(limit = 4): Promise<string[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<{ initials: string }>(
    'SELECT initials FROM (SELECT initials, taken_at FROM readings ORDER BY taken_at DESC LIMIT 400) GROUP BY initials ORDER BY MAX(taken_at) DESC LIMIT ?',
    [limit],
  );
  return rows.map((r) => r.initials);
}

export async function listAllReadings(): Promise<Reading[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ReadingRow>(`SELECT ${READING_COLUMNS} FROM readings ORDER BY taken_at ASC, id ASC`);
  return rows.map(toReading);
}

// ───────────────────────── Corrective actions ─────────────────────────

export async function listActions(): Promise<ActionOption[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ActionRow>('SELECT id, label FROM actions ORDER BY position ASC, id ASC');
  return rows.map((r) => makeActionOption(r));
}

export async function saveAction(action: ActionOption): Promise<void> {
  const a = makeActionOption(action);
  const db = await getDB();
  await db.runAsync(
    `INSERT INTO actions (id, label, position) VALUES (?, ?, COALESCE((SELECT MAX(position) + 1 FROM actions), 0))
     ON CONFLICT(id) DO UPDATE SET label=excluded.label`,
    [a.id, a.label],
  );
}

/** Past readings keep the label they were saved with, so removing an action never changes history. */
export async function deleteAction(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM actions WHERE id = ?', [id]);
}

// ───────────────────────── Daily checklist ─────────────────────────

export async function listItems(): Promise<ChecklistItem[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ItemRow>('SELECT id, name, phase FROM checklist_items ORDER BY position ASC, id ASC');
  return rows.map((r) => makeItem(r));
}

export async function saveItem(item: ChecklistItem): Promise<void> {
  const i = makeItem(item);
  const db = await getDB();
  await db.runAsync(
    `INSERT INTO checklist_items (id, name, phase, position) VALUES (?, ?, ?, COALESCE((SELECT MAX(position) + 1 FROM checklist_items), 0))
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, phase=excluded.phase`,
    [i.id, i.name, i.phase],
  );
}

export async function saveItems(items: readonly ChecklistItem[]): Promise<void> {
  const valid = items.map(makeItem);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const i of valid) {
      await txn.runAsync(
        'INSERT INTO checklist_items (id, name, phase, position) VALUES (?, ?, ?, COALESCE((SELECT MAX(position) + 1 FROM checklist_items), 0))',
        [i.id, i.name, i.phase],
      );
    }
  });
}

/** Deletes a task and its tick history. Callers must confirm with the user first. */
export async function deleteItem(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM checklist_items WHERE id = ?', [id]);
}

export async function ticksBetween(from: DateKey, to: DateKey): Promise<ChecklistTick[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<TickRow>(
    'SELECT id, item_id, date, done_at, initials FROM checklist_ticks WHERE date >= ? AND date <= ? ORDER BY date ASC, done_at ASC',
    [from, to],
  );
  return rows.map(toTick);
}

export async function saveTick(tick: ChecklistTick): Promise<void> {
  const t = makeTick(tick);
  const db = await getDB();
  await db.runAsync(
    `INSERT INTO checklist_ticks (id, item_id, date, done_at, initials) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(item_id, date) DO NOTHING`,
    [t.id, t.itemId, t.date, t.doneAt, t.initials],
  );
}

/** Callers must confirm with the user first. */
export async function deleteTick(itemId: string, date: DateKey): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM checklist_ticks WHERE item_id = ? AND date = ?', [itemId, date]);
}

export async function listAllTicks(): Promise<ChecklistTick[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<TickRow>('SELECT id, item_id, date, done_at, initials FROM checklist_ticks ORDER BY date ASC, done_at ASC');
  return rows.map(toTick);
}

// ───────────────────────── Backup, restore, delete ─────────────────────────

export async function loadCollections(): Promise<Collections> {
  const [units, actions, readings, items, ticks] = await Promise.all([listUnits(), listActions(), listAllReadings(), listItems(), listAllTicks()]);
  return { units, actions, readings, items, ticks };
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = Date.now();
  await db.withExclusiveTransactionAsync(async (txn) => {
    // Links between readings are checked at the end: a recheck can be dated before its reading if the clock was changed.
    await txn.execAsync('PRAGMA defer_foreign_keys = ON');
    await txn.runAsync('DELETE FROM checklist_ticks');
    await txn.runAsync('DELETE FROM checklist_items');
    await txn.runAsync('DELETE FROM readings');
    await txn.runAsync('DELETE FROM actions');
    await txn.runAsync('DELETE FROM units');
    for (const [i, u] of backup.units.entries()) await txn.runAsync(UNIT_INSERT, unitParams(u, now + i));
    for (const [i, a] of backup.actions.entries()) await txn.runAsync('INSERT INTO actions (id, label, position) VALUES (?, ?, ?)', [a.id, a.label, i]);
    for (const r of backup.readings) await txn.runAsync(READING_INSERT, readingParams(r));
    for (const [i, it] of backup.items.entries()) await txn.runAsync('INSERT INTO checklist_items (id, name, phase, position) VALUES (?, ?, ?, ?)', [it.id, it.name, it.phase, i]);
    for (const t of backup.ticks) await txn.runAsync('INSERT INTO checklist_ticks (id, item_id, date, done_at, initials) VALUES (?, ?, ?, ?, ?)', [t.id, t.itemId, t.date, t.doneAt, t.initials]);
    await txn.runAsync("INSERT INTO preferences (key, value) VALUES ('actions-seeded', 'true') ON CONFLICT(key) DO UPDATE SET value=excluded.value");
    if (backup.version === 1) {
      const limits = backup.units.flatMap((u) => [u.minTenths, u.maxTenths]).filter((v) => v !== null);
      await restoreExactLimits(txn, backupScale(limits, await savedScale(txn)));
    }
  });
}

/** Removes every unit, reading, task and preference, then restores the starter corrective actions. Callers must confirm twice. */
export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM checklist_ticks');
    await txn.runAsync('DELETE FROM checklist_items');
    await txn.runAsync('DELETE FROM readings');
    await txn.runAsync('DELETE FROM actions');
    await txn.runAsync('DELETE FROM units');
    await txn.runAsync('DELETE FROM preferences');
    await seedActions(txn);
  });
}

// ───────────────────────── Preferences ─────────────────────────

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, value]);
}
