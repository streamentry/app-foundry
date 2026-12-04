/**
 * Seasonal checklists, CSV export and whole-collection backup validation.
 */
import {
  cleanText, COMPONENT_LABELS, formatMoney, makeComponent, makeEntry, makeReading, makeRig, MAX_REF, METER_LABELS,
  PERFORMER_LABELS,
  type ComponentKind, type DistanceUnit, type HourMeter, type Meter, type MeterReading, type Performer, type Rig,
  type RigComponent, type RigKind, type ServiceEntry,
} from './rig.ts';
import { sortEntries } from './due.ts';

// ───────────────────────────── seasonal checklists

export const SEASONS = ['dewinterize', 'winterize'] as const;
export type Season = (typeof SEASONS)[number];
export const SEASON_LABELS: Readonly<Record<Season, string>> = { dewinterize: 'De-winterize', winterize: 'Winterize' };

export interface ChecklistItem {
  readonly id: string;
  readonly rigId: string;
  readonly season: Season;
  readonly text: string;
  readonly done: boolean;
  readonly position: number;
}

export const MAX_CHECKLIST_ITEMS = 80;

/**
 * Editable starting points, not procedures. Every item defers to the owner's own manuals; the
 * owner can rename, delete or add items. RigAtlas does not claim these are complete or correct
 * for any particular rig.
 */
export const STARTER_ITEMS: Readonly<Record<Season, readonly string[]>> = {
  dewinterize: [
    'Look over roof, seams and sealant',
    'Flush antifreeze from water lines (per your manual)',
    'Sanitize the fresh water system (per your manual)',
    'Check tire pressures and date codes',
    'Reconnect and check house batteries',
    'Test LP, smoke and CO alarms',
    'Return water heater bypass to normal before heating',
    'Run the generator (per your manual)',
    'Check slide-out seals and operation',
    'Check lights and brakes before the first trip',
  ],
  winterize: [
    'Drain fresh, grey and black tanks',
    'Drain the water heater once cool',
    'Set the water heater bypass',
    'Blow out lines or add RV antifreeze (per your manual)',
    'Charge, maintain or remove house batteries',
    'Close LP tank valves',
    'Cover vents and the A/C shroud',
    'Look over roof and seal gaps',
    'Check for rodent entry points',
    'Record odometer and generator hours',
  ],
};

export function makeChecklistItem(input: ChecklistItem): ChecklistItem {
  if (!input.id || !input.rigId) throw new RangeError('Missing id');
  if (!SEASONS.includes(input.season)) throw new RangeError('Unknown checklist');
  if (!Number.isSafeInteger(input.position) || input.position < 0) throw new RangeError('Invalid position');
  if (typeof input.done !== 'boolean') throw new RangeError('Invalid check state');
  return {
    id: input.id,
    rigId: input.rigId,
    season: input.season,
    text: cleanText(input.text, MAX_REF, 'Checklist item', true),
    done: input.done,
    position: input.position,
  };
}

export function starterItems(rigId: string, season: Season, startPosition: number, makeId: () => string): ChecklistItem[] {
  return STARTER_ITEMS[season].map((text, i) => makeChecklistItem({
    id: makeId(), rigId, season, text, done: false, position: startPosition + i,
  }));
}

export function checklistFor(items: readonly ChecklistItem[], rigId: string, season: Season): ChecklistItem[] {
  return items.filter((i) => i.rigId === rigId && i.season === season).sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

export function checklistProgress(items: readonly ChecklistItem[]): { readonly done: number; readonly total: number } {
  return { done: items.filter((i) => i.done).length, total: items.length };
}

export function nextPosition(items: readonly ChecklistItem[]): number {
  return items.reduce((max, i) => Math.max(max, i.position + 1), 0);
}

// ───────────────────────────── CSV

/** CSV cell with spreadsheet formula-injection protection. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export function toCSV(rigs: readonly Rig[], components: readonly RigComponent[], entries: readonly ServiceEntry[]): string {
  const rigById = new Map(rigs.map((r) => [r.id, r]));
  const compById = new Map(components.map((c) => [c.id, c]));
  const rows = [['Rig', 'Component', 'Type', 'Date', 'Odometer', 'Distance unit', 'Hours', 'Hour meter', 'Done by', 'Shop', 'Cost', 'Manual reference', 'Note']];
  for (const e of sortEntries(entries)) {
    const c = compById.get(e.componentId);
    const r = c ? rigById.get(c.rigId) : undefined;
    if (!c || !r) continue;
    rows.push([
      r.name, c.name, COMPONENT_LABELS[c.kind], e.date,
      e.odometer === null ? '' : String(e.odometer), r.distanceUnit,
      e.hours === null ? '' : String(e.hours), e.hours === null ? '' : METER_LABELS[c.hourMeter],
      PERFORMER_LABELS[e.performer], e.shop, formatMoney(e.costMinor), e.manualRef, e.note,
    ]);
  }
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// ───────────────────────────── backup

export const BACKUP_FORMAT = 'rigatlas-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_RIGS = 100;
export const MAX_BACKUP_COMPONENTS = 2_000;
export const MAX_BACKUP_ENTRIES = 20_000;
export const MAX_BACKUP_READINGS = 20_000;
export const MAX_BACKUP_CHECKLIST = 5_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly rigs: readonly Rig[];
  readonly components: readonly RigComponent[];
  readonly entries: readonly ServiceEntry[];
  readonly readings: readonly MeterReading[];
  readonly checklist: readonly ChecklistItem[];
}

export interface RecordSet {
  readonly rigs: readonly Rig[];
  readonly components: readonly RigComponent[];
  readonly entries: readonly ServiceEntry[];
  readonly readings: readonly MeterReading[];
  readonly checklist: readonly ChecklistItem[];
}

export function makeBackup(records: RecordSet, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...records };
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Record<string, unknown>;
}

function str(r: Record<string, unknown>, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}

function num(r: Record<string, unknown>, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function nullableNumber(r: Record<string, unknown>, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function list(root: Record<string, unknown>, key: string, max: number): unknown[] {
  const v = root[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  if (v.length > max) throw new RangeError('Backup is too large');
  return v;
}

function uniqueIds(items: readonly { readonly id: string }[], label: string): Set<string> {
  const ids = new Set(items.map((i) => i.id));
  if (ids.size !== items.length) throw new RangeError(`Backup has duplicate ${label}`);
  return ids;
}

/** Validates the entire backup — every field, id, link, bound and the version — before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a RigAtlas backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT) throw new RangeError('This file is not a RigAtlas backup');
  if (typeof root.version !== 'number') throw new RangeError('This file is not a RigAtlas backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of RigAtlas');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');

  const rigs = list(root, 'rigs', MAX_BACKUP_RIGS).map((v) => {
    const r = asRecord(v, 'Rig');
    return makeRig({ id: str(r, 'id'), name: str(r, 'name'), kind: str(r, 'kind') as RigKind, distanceUnit: str(r, 'distanceUnit') as DistanceUnit, notes: str(r, 'notes') });
  });
  const rigIds = uniqueIds(rigs, 'rigs');

  const components = list(root, 'components', MAX_BACKUP_COMPONENTS).map((v) => {
    const r = asRecord(v, 'Component');
    return makeComponent({
      id: str(r, 'id'), rigId: str(r, 'rigId'), name: str(r, 'name'), kind: str(r, 'kind') as ComponentKind,
      intervalMonths: nullableNumber(r, 'intervalMonths'), intervalDistance: nullableNumber(r, 'intervalDistance'),
      intervalHours: nullableNumber(r, 'intervalHours'), hourMeter: str(r, 'hourMeter') as HourMeter,
      manualRef: str(r, 'manualRef'), notes: str(r, 'notes'),
    });
  });
  const componentIds = uniqueIds(components, 'components');
  if (components.some((c) => !rigIds.has(c.rigId))) throw new RangeError('Backup has components for a missing rig');

  const entries = list(root, 'entries', MAX_BACKUP_ENTRIES).map((v) => {
    const r = asRecord(v, 'Service entry');
    return makeEntry({
      id: str(r, 'id'), componentId: str(r, 'componentId'), date: str(r, 'date'),
      odometer: nullableNumber(r, 'odometer'), hours: nullableNumber(r, 'hours'), performer: str(r, 'performer') as Performer,
      shop: str(r, 'shop'), costMinor: nullableNumber(r, 'costMinor'), manualRef: str(r, 'manualRef'), note: str(r, 'note'),
    });
  });
  uniqueIds(entries, 'service entries');
  if (entries.some((e) => !componentIds.has(e.componentId))) throw new RangeError('Backup has service entries for a missing component');

  const readings = list(root, 'readings', MAX_BACKUP_READINGS).map((v) => {
    const r = asRecord(v, 'Meter reading');
    return makeReading({ id: str(r, 'id'), rigId: str(r, 'rigId'), meter: str(r, 'meter') as Meter, date: str(r, 'date'), value: num(r, 'value') });
  });
  uniqueIds(readings, 'meter readings');
  if (readings.some((m) => !rigIds.has(m.rigId))) throw new RangeError('Backup has meter readings for a missing rig');

  const checklist = list(root, 'checklist', MAX_BACKUP_CHECKLIST).map((v) => {
    const r = asRecord(v, 'Checklist item');
    if (typeof r.done !== 'boolean') throw new RangeError('Backup field done is not valid');
    return makeChecklistItem({
      id: str(r, 'id'), rigId: str(r, 'rigId'), season: str(r, 'season') as Season, text: str(r, 'text'), done: r.done, position: num(r, 'position'),
    });
  });
  uniqueIds(checklist, 'checklist items');
  if (checklist.some((i) => !rigIds.has(i.rigId))) throw new RangeError('Backup has checklist items for a missing rig');

  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, rigs, components, entries, readings, checklist };
}

export function describeBackup(b: RecordSet): string {
  const n = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
  return `${n(b.rigs.length, 'rig')}, ${n(b.components.length, 'component')}, ${n(b.entries.length, 'service')} and ${n(b.readings.length, 'meter reading')}`;
}

/** A rig's distance unit can only change while nothing has been recorded in it. */
export function canChangeDistanceUnit(
  rigId: string, components: readonly RigComponent[], entries: readonly ServiceEntry[], readings: readonly MeterReading[],
): boolean {
  const own = new Set(components.filter((c) => c.rigId === rigId).map((c) => c.id));
  if (components.some((c) => c.rigId === rigId && c.intervalDistance !== null)) return false;
  if (entries.some((e) => own.has(e.componentId) && e.odometer !== null)) return false;
  return !readings.some((r) => r.rigId === rigId && r.meter === 'odometer');
}

