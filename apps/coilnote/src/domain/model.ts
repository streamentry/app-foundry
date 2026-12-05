/**
 * CoilNote model: pieces of equipment, the visits (readings checks) recorded against them, and strict
 * constructors that validate every field. Pure functions only: no device, storage or network dependencies.
 *
 * Boundaries: CoilNote records what the technician enters and does arithmetic on it. The targets are values the
 * user enters from the equipment manufacturer; the app has no pressure-temperature data, suggests no charge and
 * makes no diagnosis.
 */
import { MAX_DELTA_TENTHS, MAX_TEMP_TENTHS_F, MAX_TOLERANCE_TENTHS, MIN_TEMP_TENTHS_F } from './units.ts';

export type DateKey = string;

export const EQUIPMENT_KINDS = ['splitAC', 'heatPump', 'packageUnit', 'miniSplit', 'furnace', 'other'] as const;
export type EquipmentKind = (typeof EQUIPMENT_KINDS)[number];
export const KIND_LABELS: Readonly<Record<EquipmentKind, string>> = {
  splitAC: 'Split AC',
  heatPump: 'Heat pump',
  packageUnit: 'Package unit',
  miniSplit: 'Mini-split',
  furnace: 'Furnace',
  other: 'Other',
};

export const METERING_DEVICES = ['txv', 'fixedOrifice', 'unknown'] as const;
export type MeteringDevice = (typeof METERING_DEVICES)[number];
export const METERING_LABELS: Readonly<Record<MeteringDevice, string>> = {
  txv: 'TXV / EEV',
  fixedOrifice: 'Fixed orifice',
  unknown: 'Unknown',
};

export const ADDED_UNITS = ['oz', 'g'] as const;
export type AddedUnit = (typeof ADDED_UNITS)[number];

/** A target with a tolerance, both in tenths of a Fahrenheit degree. */
export interface Band {
  readonly target: number;
  readonly tolerance: number;
}

/** An allowed range, in tenths of a Fahrenheit degree. */
export interface Range {
  readonly min: number;
  readonly max: number;
}

export interface Targets {
  readonly superheat: Band | null;
  readonly subcooling: Band | null;
  readonly split: Range | null;
}

export const NO_TARGETS: Targets = { superheat: null, subcooling: null, split: null };

export interface Equipment {
  readonly id: string;
  /** Customer or site the unit belongs to; used to group the home list. May be empty. */
  readonly site: string;
  /** The label the technician uses for the unit, e.g. "Upstairs AC". */
  readonly name: string;
  readonly make: string;
  readonly model: string;
  readonly serial: string;
  readonly kind: EquipmentKind;
  /** Refrigerant label exactly as the owner types it from the data plate. Free text. */
  readonly refrigerant: string;
  readonly metering: MeteringDevice;
  readonly filterSize: string;
  readonly locationNote: string;
  readonly targets: Targets;
}

export const READING_KEYS = ['suctionSat', 'suctionLine', 'liquidSat', 'liquidLine', 'returnAir', 'supplyAir', 'ambient'] as const;
export type ReadingKey = (typeof READING_KEYS)[number];

/** Stored temperatures in tenths of a degree Fahrenheit. Null means not entered. */
export type Reading = Readonly<Record<ReadingKey, number | null>>;

export const EMPTY_READING: Reading = {
  suctionSat: null, suctionLine: null, liquidSat: null, liquidLine: null, returnAir: null, supplyAir: null, ambient: null,
};

export interface Visit {
  readonly id: string;
  readonly equipmentId: string;
  readonly visitedOn: DateKey;
  readonly reading: Reading;
  /** Refrigerant added, in tenths of the unit below (oz or g), or null. */
  readonly addedTenths: number | null;
  readonly addedUnit: AddedUnit;
  readonly notes: string;
  /** The equipment's targets as they were when the check was saved, so history keeps its own yardstick. */
  readonly targets: Targets;
}

export const MAX_NAME = 80;
export const MAX_SHORT = 80;
export const MAX_NOTES = 500;
export const MAX_ADDED_TENTHS = 100_000;

// ───────────────────────── Dates ─────────────────────────

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function assertDateKey(value: string): DateKey {
  const m = DATE_RE.exec(value);
  if (!m) throw new RangeError('Dates must look like 2026-12-05');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 2200 || probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('That date does not exist');
  }
  return value;
}

export function dateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local noon on that day, so daylight-saving shifts never move it to another date. */
export function fromDateKey(key: DateKey): Date {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

// ───────────────────────── Validation ─────────────────────────

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function assertId(value: string, label: string): string {
  if (!ID_RE.test(value)) throw new RangeError(`${label} is not valid`);
  return value;
}

function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

function assertInt(value: unknown, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${label} is out of range`);
  }
  return value;
}

function makeBand(band: Band | null, label: string): Band | null {
  if (band === null) return null;
  return {
    target: assertInt(band.target, -MAX_DELTA_TENTHS, MAX_DELTA_TENTHS, `${label} target`),
    tolerance: assertInt(band.tolerance, 0, MAX_TOLERANCE_TENTHS, `${label} tolerance`),
  };
}

export function makeTargets(input: Targets): Targets {
  const split = input.split;
  if (split !== null) {
    assertInt(split.min, -MAX_DELTA_TENTHS, MAX_DELTA_TENTHS, 'Split minimum');
    assertInt(split.max, -MAX_DELTA_TENTHS, MAX_DELTA_TENTHS, 'Split maximum');
    if (split.min > split.max) throw new RangeError('Split minimum must not be above the maximum');
  }
  return {
    superheat: makeBand(input.superheat, 'Superheat'),
    subcooling: makeBand(input.subcooling, 'Subcooling'),
    split: split === null ? null : { min: split.min, max: split.max },
  };
}

export function makeEquipment(input: Equipment): Equipment {
  if (!EQUIPMENT_KINDS.includes(input.kind)) throw new RangeError('Unknown equipment kind');
  if (!METERING_DEVICES.includes(input.metering)) throw new RangeError('Unknown metering device');
  return {
    id: assertId(input.id, 'Equipment id'),
    site: cleanText(input.site, MAX_NAME, 'Site'),
    name: cleanText(input.name, MAX_NAME, 'Unit label', true),
    make: cleanText(input.make, MAX_SHORT, 'Make'),
    model: cleanText(input.model, MAX_SHORT, 'Model'),
    serial: cleanText(input.serial, MAX_SHORT, 'Serial'),
    kind: input.kind,
    refrigerant: cleanText(input.refrigerant, MAX_SHORT, 'Refrigerant'),
    metering: input.metering,
    filterSize: cleanText(input.filterSize, MAX_SHORT, 'Filter size'),
    locationNote: cleanText(input.locationNote, MAX_NOTES, 'Location note'),
    targets: makeTargets(input.targets),
  };
}

export function makeReading(input: Reading): Reading {
  const out: Record<ReadingKey, number | null> = { ...EMPTY_READING };
  for (const key of READING_KEYS) {
    const value = input[key];
    out[key] = value === null ? null : assertInt(value, MIN_TEMP_TENTHS_F, MAX_TEMP_TENTHS_F, 'A temperature');
  }
  return out;
}

export function hasAnyTemperature(reading: Reading): boolean {
  return READING_KEYS.some((key) => reading[key] !== null);
}

export function makeVisit(input: Visit): Visit {
  if (!ADDED_UNITS.includes(input.addedUnit)) throw new RangeError('Unknown refrigerant unit');
  const reading = makeReading(input.reading);
  if (!hasAnyTemperature(reading)) throw new RangeError('Enter at least one temperature');
  return {
    id: assertId(input.id, 'Visit id'),
    equipmentId: assertId(input.equipmentId, 'Equipment id'),
    visitedOn: assertDateKey(input.visitedOn),
    reading,
    addedTenths: input.addedTenths === null ? null : assertInt(input.addedTenths, 0, MAX_ADDED_TENTHS, 'Refrigerant added'),
    addedUnit: input.addedUnit,
    notes: cleanText(input.notes, MAX_NOTES, 'Notes'),
    targets: makeTargets(input.targets),
  };
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}

/** Newest first: by visit date, then by id (ids begin with a base-36 timestamp). */
export function compareVisitsNewestFirst(a: Visit, b: Visit): number {
  return b.visitedOn.localeCompare(a.visitedOn) || b.id.localeCompare(a.id);
}
