/** Backup file: make and parse. Parsing validates the whole collection and every link before anything is stored. */
import { cleanText } from './text.ts';
import { makeAircraft, makeItem, makeLogEntry, makeTachReading } from './model.ts';
import type { Aircraft, LogEntry, MaintItem, TachKind, TachReading } from './types.ts';

export const BACKUP_FORMAT = 'taillog-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_AIRCRAFT = 50;
export const MAX_BACKUP_ITEMS = 2_000;
export const MAX_BACKUP_ENTRIES = 50_000;
export const MAX_BACKUP_READINGS = 50_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly aircraft: readonly Aircraft[];
  readonly items: readonly MaintItem[];
  readonly entries: readonly LogEntry[];
  readonly readings: readonly TachReading[];
}

export function makeBackup(
  aircraft: readonly Aircraft[], items: readonly MaintItem[], entries: readonly LogEntry[], readings: readonly TachReading[], now: Date,
): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), aircraft, items, entries, readings };
}

type Rec = Record<string, unknown>;

function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}

function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}

function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}

function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function nullableNum(r: Rec, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function bool(r: Rec, key: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
  return v;
}

function strList(r: Rec, key: string): string[] {
  const v = r[key];
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) throw new RangeError(`Backup field ${key} is not a list of text`);
  return v as string[];
}

function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}

function parseRoot(json: string): Rec {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a TailLog backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a TailLog backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of TailLog');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const lists = [root.aircraft, root.items, root.entries, root.readings];
  if (lists.some((l) => !Array.isArray(l))) throw new RangeError('Backup is incomplete');
  const [a, i, e, r] = lists as unknown[][];
  if ((a?.length ?? 0) > MAX_BACKUP_AIRCRAFT || (i?.length ?? 0) > MAX_BACKUP_ITEMS
    || (e?.length ?? 0) > MAX_BACKUP_ENTRIES || (r?.length ?? 0) > MAX_BACKUP_READINGS) {
    throw new RangeError('Backup is too large');
  }
  return root;
}

function parseAircraft(list: readonly unknown[]): Aircraft[] {
  return list.map((v) => {
    const r = asRecord(v, 'Aircraft');
    return makeAircraft({
      id: str(r, 'id'), tail: str(r, 'tail'), makeModel: str(r, 'makeModel'), serial: str(r, 'serial'),
      engineNote: str(r, 'engineNote'), tachTenths: num(r, 'tachTenths'), tachDate: str(r, 'tachDate'),
      leadTenths: num(r, 'leadTenths'), leadDays: num(r, 'leadDays'),
    });
  });
}

function parseItems(list: readonly unknown[]): MaintItem[] {
  return list.map((v) => {
    const r = asRecord(v, 'Item');
    return makeItem({
      id: str(r, 'id'), aircraftId: str(r, 'aircraftId'), name: str(r, 'name'),
      intervalTenths: nullableNum(r, 'intervalTenths'), intervalMonths: nullableNum(r, 'intervalMonths'),
      endOfMonth: bool(r, 'endOfMonth'), lastDoneDate: nullableStr(r, 'lastDoneDate'),
      lastDoneTenths: nullableNum(r, 'lastDoneTenths'), starter: bool(r, 'starter'), notes: str(r, 'notes'),
    });
  });
}

function parseEntries(list: readonly unknown[]): LogEntry[] {
  return list.map((v) => {
    const r = asRecord(v, 'Entry');
    return makeLogEntry({
      id: str(r, 'id'), aircraftId: str(r, 'aircraftId'), date: str(r, 'date'), tachTenths: num(r, 'tachTenths'),
      description: str(r, 'description'), performedBy: str(r, 'performedBy'), certNumber: str(r, 'certNumber'),
      itemIds: strList(r, 'itemIds'), notes: str(r, 'notes'),
    });
  });
}

function parseReadings(list: readonly unknown[]): TachReading[] {
  return list.map((v) => {
    const r = asRecord(v, 'Tach reading');
    return makeTachReading({
      id: str(r, 'id'), aircraftId: str(r, 'aircraftId'), date: str(r, 'date'), tenths: num(r, 'tenths'),
      kind: str(r, 'kind') as TachKind,
    });
  });
}

/** Validates shapes, bounds, unique ids and every link (items, entries, readings, and entry items on the same aircraft). */
export function parseBackup(json: string): Backup {
  const root = parseRoot(json);
  const aircraft = parseAircraft(root.aircraft as unknown[]);
  const items = parseItems(root.items as unknown[]);
  const entries = parseEntries(root.entries as unknown[]);
  const readings = parseReadings(root.readings as unknown[]);
  assertUnique(aircraft.map((a) => a.id), 'aircraft');
  assertUnique(items.map((i) => i.id), 'items');
  assertUnique(entries.map((e) => e.id), 'entries');
  assertUnique(readings.map((r) => r.id), 'tach readings');
  assertUnique(aircraft.map((a) => a.tail), 'tail numbers');
  const planeIds = new Set(aircraft.map((a) => a.id));
  if (items.some((i) => !planeIds.has(i.aircraftId))) throw new RangeError('Backup has items for a missing aircraft');
  if (entries.some((e) => !planeIds.has(e.aircraftId))) throw new RangeError('Backup has entries for a missing aircraft');
  if (readings.some((r) => !planeIds.has(r.aircraftId))) throw new RangeError('Backup has tach readings for a missing aircraft');
  const itemPlane = new Map(items.map((i) => [i.id, i.aircraftId]));
  for (const e of entries) {
    for (const id of e.itemIds) {
      const owner = itemPlane.get(id);
      if (owner === undefined) throw new RangeError('Backup has an entry that lists a missing item');
      if (owner !== e.aircraftId) throw new RangeError('Backup has an entry that lists an item from another aircraft');
    }
  }
  const exportedAt = typeof root.exportedAt === 'string' ? cleanText(root.exportedAt, 40, 'Export time') : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, aircraft, items, entries, readings };
}
