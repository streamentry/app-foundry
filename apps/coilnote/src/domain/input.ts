/**
 * Turns what the technician typed into validated stored values, field by field. A field that cannot be read
 * reports an inline error and is never coerced; blank optional fields stay null.
 */
import {
  EMPTY_READING, READING_KEYS, MAX_ADDED_TENTHS, type Band, type Range, type Reading, type ReadingKey, type Targets,
} from './model.ts';
import {
  formatTenths, MAX_TOLERANCE_TENTHS, parseDelta, parseTemp, parseTenths, toDisplayDelta, toDisplayTemp, type TempUnit,
} from './units.ts';

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'That value cannot be read';
}

// ───────────────────────── Readings ─────────────────────────

export type ReadingText = Readonly<Record<ReadingKey, string>>;

export const EMPTY_READING_TEXT: ReadingText = {
  suctionSat: '', suctionLine: '', liquidSat: '', liquidLine: '', returnAir: '', supplyAir: '', ambient: '',
};

export interface ParsedReading {
  readonly reading: Reading;
  readonly errors: Readonly<Partial<Record<ReadingKey, string>>>;
  /** True when no field has an error and at least one temperature is entered. */
  readonly canSave: boolean;
}

export function parseReadingText(text: ReadingText, unit: TempUnit): ParsedReading {
  const values: Record<ReadingKey, number | null> = { ...EMPTY_READING };
  const errors: Partial<Record<ReadingKey, string>> = {};
  for (const key of READING_KEYS) {
    try {
      values[key] = parseTemp(text[key], unit);
    } catch (e: unknown) {
      errors[key] = message(e);
    }
  }
  const entered = READING_KEYS.some((key) => values[key] !== null);
  return { reading: values, errors, canSave: entered && Object.keys(errors).length === 0 };
}

/** Refrigerant added, typed in oz or g, with at most one decimal. Blank is allowed. */
export function parseAdded(text: string): { tenths: number | null; error: string | null } {
  try {
    const tenths = parseTenths(text);
    if (tenths !== null && (tenths < 0 || tenths > MAX_ADDED_TENTHS)) throw new RangeError('Enter an amount from 0 to 10000');
    return { tenths, error: null };
  } catch (e: unknown) {
    return { tenths: null, error: message(e) };
  }
}

// ───────────────────────── Targets ─────────────────────────

export const TARGET_KEYS = ['superheatTarget', 'superheatTol', 'subcoolingTarget', 'subcoolingTol', 'splitMin', 'splitMax'] as const;
export type TargetKey = (typeof TARGET_KEYS)[number];
export type TargetsText = Readonly<Record<TargetKey, string>>;

export const EMPTY_TARGETS_TEXT: TargetsText = {
  superheatTarget: '', superheatTol: '', subcoolingTarget: '', subcoolingTol: '', splitMin: '', splitMax: '',
};

export interface ParsedTargets {
  readonly targets: Targets;
  readonly errors: Readonly<Partial<Record<TargetKey, string>>>;
  readonly valid: boolean;
}

function parseBand(
  text: TargetsText, targetKey: TargetKey, tolKey: TargetKey, unit: TempUnit, errors: Partial<Record<TargetKey, string>>,
): Band | null {
  const read = (key: TargetKey, min?: number, max?: number): number | null => {
    try {
      return parseDelta(text[key], unit, min, max);
    } catch (e: unknown) {
      errors[key] = message(e);
      return null;
    }
  };
  const target = read(targetKey);
  const tolerance = read(tolKey, 0, MAX_TOLERANCE_TENTHS);
  if (errors[targetKey] || errors[tolKey]) return null;
  if (target === null && tolerance === null) return null;
  if (target === null) { errors[targetKey] = 'Enter the target too, or clear the tolerance'; return null; }
  if (tolerance === null) { errors[tolKey] = 'Enter the tolerance too, or clear the target'; return null; }
  return { target, tolerance };
}

function parseRange(text: TargetsText, unit: TempUnit, errors: Partial<Record<TargetKey, string>>): Range | null {
  const read = (key: TargetKey): number | null => {
    try {
      return parseDelta(text[key], unit);
    } catch (e: unknown) {
      errors[key] = message(e);
      return null;
    }
  };
  const min = read('splitMin');
  const max = read('splitMax');
  if (errors.splitMin || errors.splitMax) return null;
  if (min === null && max === null) return null;
  if (min === null) { errors.splitMin = 'Enter the minimum too, or clear the maximum'; return null; }
  if (max === null) { errors.splitMax = 'Enter the maximum too, or clear the minimum'; return null; }
  if (min > max) { errors.splitMin = 'The minimum must not be above the maximum'; return null; }
  return { min, max };
}

export function parseTargetsText(text: TargetsText, unit: TempUnit): ParsedTargets {
  const errors: Partial<Record<TargetKey, string>> = {};
  const targets: Targets = {
    superheat: parseBand(text, 'superheatTarget', 'superheatTol', unit, errors),
    subcooling: parseBand(text, 'subcoolingTarget', 'subcoolingTol', unit, errors),
    split: parseRange(text, unit, errors),
  };
  return { targets, errors, valid: Object.keys(errors).length === 0 };
}

/** Prefills the form from stored targets in the display unit. */
export function targetsToText(targets: Targets, unit: TempUnit): TargetsText {
  const d = (v: number): string => formatTenths(toDisplayDelta(v, unit));
  return {
    superheatTarget: targets.superheat ? d(targets.superheat.target) : '',
    superheatTol: targets.superheat ? d(targets.superheat.tolerance) : '',
    subcoolingTarget: targets.subcooling ? d(targets.subcooling.target) : '',
    subcoolingTol: targets.subcooling ? d(targets.subcooling.tolerance) : '',
    splitMin: targets.split ? d(targets.split.min) : '',
    splitMax: targets.split ? d(targets.split.max) : '',
  };
}

/** Stored temperature as editable text in the display unit. */
export function tempToText(f10: number | null, unit: TempUnit): string {
  return f10 === null ? '' : formatTenths(toDisplayTemp(f10, unit));
}
