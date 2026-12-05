/**
 * PitchSquare data model and strict validators. The app records what the estimator enters and does
 * arithmetic on it. It measures nothing itself. Lengths are integer tenths of an inch, pitch is the
 * integer rise per 12 of run, money is integer cents and rates are integer basis points.
 */
import { assertDateKey, type DateKey } from './dates.ts';
import { cleanText } from './text.ts';
import {
  MAX_BASIS_POINTS, MAX_LENGTH_TENTHS, MAX_LINEAR_TENTHS, MAX_MONEY_CENTS, MAX_QTY_CENTI, UNIT_SYSTEMS, type UnitSystem,
} from './units.ts';

export const MAX_NAME = 80;
export const MAX_TEXT = 500;
export const MAX_RISE = 24;
export const MAX_WASTE_BP = 5_000;
export const MAX_VALID_DAYS = 365;

export interface Job {
  readonly id: string;
  readonly client: string;
  readonly address: string;
  readonly date: DateKey;
  readonly units: UnitSystem;
  readonly wasteBp: number;
  /** Bundles per square in tenths (30 is 3.0). */
  readonly bundlesTenths: number;
  readonly taxBp: number;
  readonly validDays: number;
  readonly notes: string;
  readonly eavesT: number;
  readonly rakesT: number;
  readonly ridgesT: number;
  readonly hipsT: number;
  readonly valleysT: number;
}

export const LINEAR_KEYS = ['eavesT', 'rakesT', 'ridgesT', 'hipsT', 'valleysT'] as const;
export type LinearKey = (typeof LINEAR_KEYS)[number];
export const LINEAR_LABELS: Readonly<Record<LinearKey, string>> = {
  eavesT: 'Eaves', rakesT: 'Rakes', ridgesT: 'Ridges', hipsT: 'Hips', valleysT: 'Valleys',
};

export interface Plane {
  readonly id: string;
  readonly jobId: string;
  readonly name: string;
  readonly lengthT: number;
  readonly widthT: number;
  /** Rise per 12 of run, 0 to 24. Zero is a flat plane. */
  readonly rise: number;
  readonly position: number;
}

export const UNITS = ['square', 'bundle', 'linearFoot', 'each', 'lumpSum'] as const;
export type PriceUnit = (typeof UNITS)[number];
export const UNIT_NAMES: Readonly<Record<PriceUnit, string>> = {
  square: 'per square', bundle: 'per bundle', linearFoot: 'per linear foot', each: 'each', lumpSum: 'lump sum',
};

/** Which measured total fills a line's quantity automatically. */
export const MEASURES = [
  'squares', 'squaresWaste', 'bundles', 'eaves', 'rakes', 'ridges', 'hips', 'valleys', 'starter', 'ridgeCap', 'eavesRakes', 'none',
] as const;
export type Measure = (typeof MEASURES)[number];
export const MEASURE_LABELS: Readonly<Record<Measure, string>> = {
  squares: 'Squares (no waste)', squaresWaste: 'Squares with waste', bundles: 'Bundles', eaves: 'Eaves length', rakes: 'Rakes length',
  ridges: 'Ridges length', hips: 'Hips length', valleys: 'Valleys length', starter: 'Starter (eaves + rakes)',
  ridgeCap: 'Ridge cap (ridges + hips)', eavesRakes: 'Eaves + rakes', none: 'Type the quantity',
};
export const MEASURES_BY_UNIT: Readonly<Record<PriceUnit, readonly Measure[]>> = {
  square: ['squaresWaste', 'squares', 'none'],
  bundle: ['bundles', 'none'],
  linearFoot: ['starter', 'ridgeCap', 'eavesRakes', 'eaves', 'rakes', 'ridges', 'hips', 'valleys', 'none'],
  each: ['none'],
  lumpSum: ['none'],
};

/** A price-list entry. A null price means "not priced yet". */
export interface PriceItem {
  readonly id: string;
  readonly name: string;
  readonly unit: PriceUnit;
  readonly measure: Measure;
  readonly priceCents: number | null;
  readonly position: number;
}

/** One estimate line. Name, unit and price are copied from the list when the line is added. */
export interface JobLine {
  readonly id: string;
  readonly jobId: string;
  readonly name: string;
  readonly unit: PriceUnit;
  readonly measure: Measure;
  readonly unitPriceCents: number | null;
  /** Quantity typed by the owner in hundredths, or null to use the measured total. */
  readonly qtyCenti: number | null;
  readonly position: number;
}

export interface Settings {
  readonly units: UnitSystem;
  readonly wasteBp: number;
  readonly bundlesTenths: number;
  readonly taxBp: number;
  readonly validDays: number;
  readonly currency: string;
  readonly businessName: string;
  readonly businessContact: string;
}

export const DEFAULT_SETTINGS: Settings = {
  units: 'imperial', wasteBp: 1000, bundlesTenths: 30, taxBp: 0, validDays: 30, currency: '$', businessName: '', businessContact: '',
};

export interface StarterItem { readonly name: string; readonly unit: PriceUnit; readonly measure: Measure }

/** Generic starter names for the price list. They carry no prices, and every name and unit is editable. */
export const STARTER_ITEMS: readonly StarterItem[] = [
  { name: 'Shingles', unit: 'square', measure: 'squaresWaste' },
  { name: 'Underlayment', unit: 'square', measure: 'squares' },
  { name: 'Drip edge', unit: 'linearFoot', measure: 'eavesRakes' },
  { name: 'Ridge cap', unit: 'linearFoot', measure: 'ridgeCap' },
  { name: 'Starter', unit: 'linearFoot', measure: 'starter' },
  { name: 'Ice and water barrier', unit: 'linearFoot', measure: 'valleys' },
  { name: 'Tear-off labour', unit: 'square', measure: 'squares' },
  { name: 'Install labour', unit: 'square', measure: 'squares' },
];

// ───────────────────────── Validators ─────────────────────────

function int(value: number, min: number, max: number, message: string): number {
  if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(message);
  return value;
}

function nullableInt(value: number | null, max: number, message: string): number | null {
  return value === null ? null : int(value, 0, max, message);
}

export function makeJob(input: Job): Job {
  if (!input.id) throw new RangeError('Missing id');
  if (!UNIT_SYSTEMS.includes(input.units)) throw new RangeError('Unknown unit system');
  const lin = (k: LinearKey): number => int(input[k], 0, MAX_LINEAR_TENTHS, `${LINEAR_LABELS[k]} length is out of range`);
  return {
    id: input.id,
    client: cleanText(input.client, MAX_NAME, 'Client', true),
    address: cleanText(input.address, MAX_TEXT, 'Address'),
    date: assertDateKey(input.date),
    units: input.units,
    wasteBp: int(input.wasteBp, 0, MAX_WASTE_BP, 'Waste must be 0 to 50 %'),
    bundlesTenths: int(input.bundlesTenths, 10, 100, 'Bundles per square must be 1 to 10'),
    taxBp: int(input.taxBp, 0, MAX_BASIS_POINTS, 'Tax must be 0 to 100 %'),
    validDays: int(input.validDays, 1, MAX_VALID_DAYS, 'Validity must be 1 to 365 days'),
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
    eavesT: lin('eavesT'),
    rakesT: lin('rakesT'),
    ridgesT: lin('ridgesT'),
    hipsT: lin('hipsT'),
    valleysT: lin('valleysT'),
  };
}

export function makePlane(input: Plane): Plane {
  if (!input.id || !input.jobId) throw new RangeError('Missing id');
  return {
    id: input.id,
    jobId: input.jobId,
    name: cleanText(input.name, MAX_NAME, 'Plane name', true),
    lengthT: int(input.lengthT, 1, MAX_LENGTH_TENTHS, 'Length must be more than zero and at most 1,000 ft'),
    widthT: int(input.widthT, 1, MAX_LENGTH_TENTHS, 'Width must be more than zero and at most 1,000 ft'),
    rise: int(input.rise, 0, MAX_RISE, 'Pitch must be a rise of 0 to 24 in 12'),
    position: int(input.position, 0, 1_000_000, 'Position is out of range'),
  };
}

function checkUnitMeasure(unit: PriceUnit, measure: Measure): void {
  if (!UNITS.includes(unit)) throw new RangeError('Unknown unit');
  if (!MEASURES_BY_UNIT[unit].includes(measure)) throw new RangeError('That quantity source does not match the unit');
}

export function makePriceItem(input: PriceItem): PriceItem {
  if (!input.id) throw new RangeError('Missing id');
  checkUnitMeasure(input.unit, input.measure);
  return {
    id: input.id,
    name: cleanText(input.name, MAX_NAME, 'Item name', true),
    unit: input.unit,
    measure: input.measure,
    priceCents: nullableInt(input.priceCents, MAX_MONEY_CENTS, 'Price is out of range'),
    position: int(input.position, 0, 1_000_000, 'Position is out of range'),
  };
}

export function makeLine(input: JobLine): JobLine {
  if (!input.id || !input.jobId) throw new RangeError('Missing id');
  checkUnitMeasure(input.unit, input.measure);
  return {
    id: input.id,
    jobId: input.jobId,
    name: cleanText(input.name, MAX_NAME, 'Line name', true),
    unit: input.unit,
    measure: input.measure,
    unitPriceCents: nullableInt(input.unitPriceCents, MAX_MONEY_CENTS, 'Price is out of range'),
    qtyCenti: nullableInt(input.qtyCenti, MAX_QTY_CENTI, 'Quantity is out of range'),
    position: int(input.position, 0, 1_000_000, 'Position is out of range'),
  };
}

export function makeSettings(input: Settings): Settings {
  if (!UNIT_SYSTEMS.includes(input.units)) throw new RangeError('Unknown unit system');
  return {
    units: input.units,
    wasteBp: int(input.wasteBp, 0, MAX_WASTE_BP, 'Waste must be 0 to 50 %'),
    bundlesTenths: int(input.bundlesTenths, 10, 100, 'Bundles per square must be 1 to 10'),
    taxBp: int(input.taxBp, 0, MAX_BASIS_POINTS, 'Tax must be 0 to 100 %'),
    validDays: int(input.validDays, 1, MAX_VALID_DAYS, 'Validity must be 1 to 365 days'),
    currency: cleanText(input.currency, 4, 'Currency symbol', true),
    businessName: cleanText(input.businessName, MAX_NAME, 'Business name'),
    businessContact: cleanText(input.businessContact, MAX_TEXT, 'Contact details'),
  };
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}

/** The next free position in an ordered list. */
export function nextPosition(items: readonly { readonly position: number }[]): number {
  return items.reduce((max, item) => Math.max(max, item.position + 1), 0);
}

export function sortByPosition<T extends { readonly position: number; readonly id: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}
