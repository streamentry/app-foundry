import { makeItem, makeTick, PHASES, type ChecklistItem, type ChecklistTick, type Phase } from './checklist.ts';
import { makeActionOption, type ActionOption } from './corrective.ts';
import { asRecord, assertUnique, nullableNum, nullableStr, num, str } from './json.ts';
import { isOut, makeReading, READING_STATUSES, type Reading, type ReadingStatus } from './readings.ts';
import { makeUnit, UNIT_KINDS, type HoldUnit, type UnitKind } from './units.ts';

export const BACKUP_FORMAT = 'coldhold-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_UNITS = 200;
export const MAX_BACKUP_READINGS = 120_000;
export const MAX_BACKUP_ROWS = 20_000;

export interface Collections {
  readonly units: readonly HoldUnit[];
  readonly actions: readonly ActionOption[];
  readonly readings: readonly Reading[];
  readonly items: readonly ChecklistItem[];
  readonly ticks: readonly ChecklistTick[];
}

export interface Backup extends Collections {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
}

export function makeBackup(data: Collections, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

function oneOf<T extends string>(value: string, allowed: readonly T[], label: string): T {
  const hit = allowed.find((a) => a === value);
  if (hit === undefined) throw new RangeError(`Backup has an unknown ${label}`);
  return hit;
}

function parseUnits(rows: unknown[]): HoldUnit[] {
  const units = rows.map((v) => {
    const r = asRecord(v, 'Unit');
    return makeUnit({
      id: str(r, 'id'), name: str(r, 'name'), kind: oneOf<UnitKind>(str(r, 'kind'), UNIT_KINDS, 'unit kind'),
      minTenths: nullableNum(r, 'minTenths'), maxTenths: nullableNum(r, 'maxTenths'), intervalHours: num(r, 'intervalHours'),
    });
  });
  assertUnique(units.map((u) => u.id), 'units');
  return units;
}

function parseReadings(rows: unknown[], units: readonly HoldUnit[]): Reading[] {
  const readings = rows.map((v) => {
    const r = asRecord(v, 'Reading');
    return makeReading({
      id: str(r, 'id'), unitId: str(r, 'unitId'), takenAt: num(r, 'takenAt'), tenths: num(r, 'tenths'),
      initials: str(r, 'initials'), status: oneOf<ReadingStatus>(str(r, 'status'), READING_STATUSES, 'reading status'),
      bandMin: nullableNum(r, 'bandMin'), bandMax: nullableNum(r, 'bandMax'), action: str(r, 'action'),
      note: str(r, 'note'), recheckOf: nullableStr(r, 'recheckOf'),
    });
  });
  assertUnique(readings.map((r) => r.id), 'readings');
  const unitIds = new Set(units.map((u) => u.id));
  const byId = new Map(readings.map((r) => [r.id, r]));
  for (const r of readings) {
    if (!unitIds.has(r.unitId)) throw new RangeError('Backup has readings for a missing unit');
    if (r.recheckOf === null) continue;
    const origin = byId.get(r.recheckOf);
    if (!origin) throw new RangeError('Backup has a recheck of a missing reading');
    if (origin.unitId !== r.unitId) throw new RangeError('Backup has a recheck linked to another unit');
    if (!isOut(origin.status)) throw new RangeError('Backup has a recheck of an in-range reading');
    if (origin.takenAt >= r.takenAt) throw new RangeError('Backup has a recheck dated before its reading');
  }
  return readings;
}

function parseChecklist(itemRows: unknown[], tickRows: unknown[]): { items: ChecklistItem[]; ticks: ChecklistTick[] } {
  const items = itemRows.map((v) => {
    const r = asRecord(v, 'Task');
    return makeItem({ id: str(r, 'id'), name: str(r, 'name'), phase: oneOf<Phase>(str(r, 'phase'), PHASES, 'task phase') });
  });
  assertUnique(items.map((i) => i.id), 'tasks');
  const ticks = tickRows.map((v) => {
    const r = asRecord(v, 'Task tick');
    return makeTick({ id: str(r, 'id'), itemId: str(r, 'itemId'), date: str(r, 'date'), doneAt: num(r, 'doneAt'), initials: str(r, 'initials') });
  });
  assertUnique(ticks.map((t) => t.id), 'task ticks');
  const itemIds = new Set(items.map((i) => i.id));
  if (ticks.some((t) => !itemIds.has(t.itemId))) throw new RangeError('Backup has task ticks for a missing task');
  assertUnique(ticks.map((t) => `${t.itemId}|${t.date}`), 'task ticks for the same day');
  return { items, ticks };
}

function parseActions(rows: unknown[]): ActionOption[] {
  const actions = rows.map((v) => {
    const r = asRecord(v, 'Action');
    return makeActionOption({ id: str(r, 'id'), label: str(r, 'label') });
  });
  assertUnique(actions.map((a) => a.id), 'actions');
  return actions;
}

/** Validates the whole backup, shapes, bounds, ids, links and the corrective-action rule, before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a ColdHold backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a ColdHold backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of ColdHold');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const { units, actions, readings, items, ticks } = root;
  if (!Array.isArray(units) || !Array.isArray(actions) || !Array.isArray(readings) || !Array.isArray(items) || !Array.isArray(ticks)) {
    throw new RangeError('Backup is incomplete');
  }
  if (units.length > MAX_BACKUP_UNITS || readings.length > MAX_BACKUP_READINGS
    || actions.length > MAX_BACKUP_ROWS || items.length > MAX_BACKUP_ROWS || ticks.length > MAX_BACKUP_READINGS) {
    throw new RangeError('Backup is too large');
  }
  const parsedUnits = parseUnits(units);
  const parsedReadings = parseReadings(readings, parsedUnits);
  const checklist = parseChecklist(items, ticks);
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : '',
    units: parsedUnits,
    actions: parseActions(actions),
    readings: parsedReadings,
    ...checklist,
  };
}
