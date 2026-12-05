/**
 * CoilNote files: CSV export (spreadsheet formula-injection safe) and the JSON backup with whole-collection
 * validation. A backup is validated completely (shapes, bounds, ids, links, targets) before anything is written.
 */
import { computeResults, resultFor } from './calc.ts';
import {
  ADDED_UNITS, EMPTY_READING, KIND_LABELS, METERING_LABELS, READING_KEYS, compareVisitsNewestFirst, makeEquipment, makeTargets,
  makeVisit, type Band, type Equipment, type EquipmentKind, type MeteringDevice, type Range, type Reading, type Targets, type Visit,
} from './model.ts';
import { formatTenths, toDisplayTemp, UNIT_LABEL, type TempUnit } from './units.ts';

// ───────────────────────── CSV ─────────────────────────

/** Text cell: spreadsheet formula-injection protection, then RFC 4180 quoting. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

const NUMERIC_CELL = /^-?\d{1,6}\.\d$/;

/** A number produced by this app (never user text). Negative values stay real numbers in a spreadsheet. */
function csvNumber(tenths: number | null): string {
  if (tenths === null) return '';
  const text = formatTenths(tenths);
  if (!NUMERIC_CELL.test(text)) throw new RangeError('Not a number');
  return text;
}

export const CSV_HEADER = [
  'Site', 'Unit', 'Make', 'Model', 'Serial', 'Kind', 'Refrigerant label', 'Metering device', 'Date', 'Temperature unit',
  'Suction sat', 'Suction line', 'Superheat', 'Superheat status',
  'Liquid sat', 'Liquid line', 'Subcooling', 'Subcooling status',
  'Return air', 'Supply air', 'Split', 'Split status',
  'Outdoor ambient', 'Refrigerant added', 'Added unit', 'Notes',
] as const;

function shownTemp(value: number | null, unit: TempUnit): string {
  return csvNumber(value === null ? null : toDisplayTemp(value, unit));
}

function visitRow(equipment: Equipment, visit: Visit, unit: TempUnit): string[] {
  const results = computeResults(visit.reading, visit.targets, unit);
  const r = visit.reading;
  const sh = resultFor(results, 'superheat');
  const sc = resultFor(results, 'subcooling');
  const sp = resultFor(results, 'split');
  return [
    csvCell(equipment.site), csvCell(equipment.name), csvCell(equipment.make), csvCell(equipment.model), csvCell(equipment.serial),
    csvCell(KIND_LABELS[equipment.kind]), csvCell(equipment.refrigerant), csvCell(METERING_LABELS[equipment.metering]),
    visit.visitedOn, UNIT_LABEL[unit],
    shownTemp(r.suctionSat, unit), shownTemp(r.suctionLine, unit), csvNumber(sh.shown), sh.word,
    shownTemp(r.liquidSat, unit), shownTemp(r.liquidLine, unit), csvNumber(sc.shown), sc.word,
    shownTemp(r.returnAir, unit), shownTemp(r.supplyAir, unit), csvNumber(sp.shown), sp.word,
    shownTemp(r.ambient, unit), csvNumber(visit.addedTenths), visit.addedTenths === null ? '' : visit.addedUnit,
    csvCell(visit.notes),
  ];
}

/** One row per visit, grouped by unit, oldest first. Temperatures are written in the chosen unit. */
export function toCSV(equipment: readonly Equipment[], visits: readonly Visit[], unit: TempUnit): string {
  const byId = new Map(equipment.map((e) => [e.id, e]));
  const rows: string[] = [CSV_HEADER.map(csvCell).join(',')];
  const sorted = [...visits].sort((a, b) => a.equipmentId.localeCompare(b.equipmentId) || compareVisitsNewestFirst(b, a));
  for (const v of sorted) {
    const e = byId.get(v.equipmentId);
    if (e) rows.push(visitRow(e, v, unit).join(','));
  }
  return `${rows.join('\r\n')}\r\n`;
}

// ───────────────────────── Backup ─────────────────────────

export const BACKUP_FORMAT = 'coilnote-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_EQUIPMENT = 2_000;
export const MAX_BACKUP_VISITS = 20_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly equipment: readonly Equipment[];
  readonly visits: readonly Visit[];
}

export function makeBackup(equipment: readonly Equipment[], visits: readonly Visit[], now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), equipment, visits };
}

type Rec = Record<string, unknown>;

function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}

function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing or not text`);
  return v;
}

function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is missing or not a number`);
  return v;
}

function nullableNum(r: Rec, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function parseBand(value: unknown, label: string): Band | null {
  if (value === null || value === undefined) return null;
  const r = asRecord(value, label);
  return { target: num(r, 'target'), tolerance: num(r, 'tolerance') };
}

function parseRange(value: unknown, label: string): Range | null {
  if (value === null || value === undefined) return null;
  const r = asRecord(value, label);
  return { min: num(r, 'min'), max: num(r, 'max') };
}

function parseTargets(value: unknown): Targets {
  const r = asRecord(value, 'Targets');
  return makeTargets({
    superheat: parseBand(r.superheat, 'Superheat target'),
    subcooling: parseBand(r.subcooling, 'Subcooling target'),
    split: parseRange(r.split, 'Split range'),
  });
}

function parseReading(value: unknown): Reading {
  const r = asRecord(value, 'Reading');
  const out: Record<string, number | null> = { ...EMPTY_READING };
  for (const key of READING_KEYS) out[key] = nullableNum(r, key);
  return out as Reading;
}

function parseEquipment(value: unknown): Equipment {
  const r = asRecord(value, 'Equipment');
  return makeEquipment({
    id: str(r, 'id'), site: str(r, 'site'), name: str(r, 'name'), make: str(r, 'make'), model: str(r, 'model'),
    serial: str(r, 'serial'), kind: str(r, 'kind') as EquipmentKind, refrigerant: str(r, 'refrigerant'),
    metering: str(r, 'metering') as MeteringDevice, filterSize: str(r, 'filterSize'), locationNote: str(r, 'locationNote'),
    targets: parseTargets(r.targets),
  });
}

function parseVisit(value: unknown): Visit {
  const r = asRecord(value, 'Visit');
  const unit = str(r, 'addedUnit');
  if (!(ADDED_UNITS as readonly string[]).includes(unit)) throw new RangeError('Backup has an unknown refrigerant unit');
  return makeVisit({
    id: str(r, 'id'), equipmentId: str(r, 'equipmentId'), visitedOn: str(r, 'visitedOn'), reading: parseReading(r.reading),
    addedTenths: nullableNum(r, 'addedTenths'), addedUnit: unit as Visit['addedUnit'], notes: str(r, 'notes'),
    targets: parseTargets(r.targets),
  });
}

function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}

/** Validates the whole backup (shapes, bounds, ids, links) before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a CoilNote backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a CoilNote backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of CoilNote');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  if (!Array.isArray(root.equipment) || !Array.isArray(root.visits)) throw new RangeError('Backup is incomplete');
  if (root.equipment.length > MAX_BACKUP_EQUIPMENT || root.visits.length > MAX_BACKUP_VISITS) throw new RangeError('Backup is too large');

  const equipment = root.equipment.map(parseEquipment);
  assertUnique(equipment.map((e) => e.id), 'equipment');
  const ids = new Set(equipment.map((e) => e.id));
  const visits = root.visits.map(parseVisit);
  assertUnique(visits.map((v) => v.id), 'visits');
  if (visits.some((v) => !ids.has(v.equipmentId))) throw new RangeError('Backup has visits for missing equipment');

  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, equipment, visits };
}
