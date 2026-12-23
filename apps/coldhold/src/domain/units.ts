import { tEn, UserError, type MessageKey, type TFn } from './messages.ts';
import { cleanText, MAX_NAME } from './text.ts';
import { fromScale, isStoredTemp, type TempScale } from './temperature.ts';

export const UNIT_KINDS = ['cold', 'hot'] as const;
export type UnitKind = (typeof UNIT_KINDS)[number];

/** English names; used for CSV, which stays English. The UI translates through KIND_KEYS. */
export const KIND_LABELS: Readonly<Record<UnitKind, string>> = { cold: 'Cold', hot: 'Hot' };
export const KIND_KEYS: Readonly<Record<UnitKind, MessageKey>> = { cold: 'kind.cold', hot: 'kind.hot' };

export const MAX_UNITS = 60;
export const MIN_INTERVAL_HOURS = 1;
export const MAX_INTERVAL_HOURS = 24;
export const DEFAULT_INTERVAL_HOURS = 4;

/**
 * One fridge, freezer, walk-in, prep rail or hot-holding unit. The owner sets the limits; a unit with no limits
 * cannot record a reading. Limits are inclusive, in tenths of °C, and either side may be left open.
 */
export interface HoldUnit {
  readonly id: string;
  readonly name: string;
  readonly kind: UnitKind;
  readonly minTenths: number | null;
  readonly maxTenths: number | null;
  readonly intervalHours: number;
}

function limit(value: number | null): number | null {
  if (value !== null && !isStoredTemp(value)) throw new UserError('err.tempRange');
  return value;
}

export function makeUnit(input: HoldUnit): HoldUnit {
  if (!UNIT_KINDS.includes(input.kind)) throw new UserError('err.generic', undefined, 'Unit kind must be cold or hot');
  const minTenths = limit(input.minTenths);
  const maxTenths = limit(input.maxTenths);
  if (minTenths !== null && maxTenths !== null && minTenths > maxTenths) throw new UserError('err.minAboveMax');
  if (!Number.isInteger(input.intervalHours) || input.intervalHours < MIN_INTERVAL_HOURS || input.intervalHours > MAX_INTERVAL_HOURS) {
    throw new UserError('err.interval', { min: MIN_INTERVAL_HOURS, max: MAX_INTERVAL_HOURS });
  }
  return {
    id: cleanText(input.id, 80, 'noun.id', true),
    name: cleanText(input.name, MAX_NAME, 'noun.unitName', true),
    kind: input.kind,
    minTenths,
    maxTenths,
    intervalHours: input.intervalHours,
  };
}

export function hasLimits(unit: Pick<HoldUnit, 'minTenths' | 'maxTenths'>): boolean {
  return unit.minTenths !== null || unit.maxTenths !== null;
}

/** "max 41.0°F", "min 135.0°F" or "38.0°F to 41.0°F"; callers format each side in the user's scale. */
export function describeLimits(unit: Pick<HoldUnit, 'minTenths' | 'maxTenths'>, format: (tenthsC: number) => string, t: TFn = tEn): string {
  const { minTenths: lo, maxTenths: hi } = unit;
  if (lo !== null && hi !== null) return t('limits.range', { min: format(lo), max: format(hi) });
  if (hi !== null) return t('limits.max', { value: format(hi) });
  if (lo !== null) return t('limits.min', { value: format(lo) });
  return t('limits.none');
}

export interface LimitSuggestion {
  /** English description, for tests and reviewers; screens show the limit itself. */
  readonly label: string;
  readonly kind: UnitKind;
  /** Display-scale tenths for each scale, so the chip fills whole numbers in the scale the user reads. */
  readonly min: Readonly<Record<TempScale, number>> | null;
  readonly max: Readonly<Record<TempScale, number>> | null;
}

/** Common reference values offered as editable starting points. They are not a rule: the owner confirms them. */
export const LIMIT_SUGGESTIONS: readonly LimitSuggestion[] = [
  { label: '41°F / 5°C max for cold holding', kind: 'cold', min: null, max: { C: 50, F: 410 } },
  { label: '0°F / -18°C max for frozen storage', kind: 'cold', min: null, max: { C: -180, F: 0 } },
  { label: '135°F / 57°C min for hot holding', kind: 'hot', min: { C: 570, F: 1350 }, max: null },
];

/** Stored tenths of °C a suggestion produces when applied in the given scale. */
export function applySuggestion(s: LimitSuggestion, scale: TempScale): { min: number | null; max: number | null } {
  return {
    min: s.min ? fromScale(s.min[scale], scale) : null,
    max: s.max ? fromScale(s.max[scale], scale) : null,
  };
}

/** Sort key keeping Cold before Hot, then by name. */
export function compareUnits(a: HoldUnit, b: HoldUnit): number {
  if (a.kind !== b.kind) return a.kind === 'cold' ? -1 : 1;
  return a.name.localeCompare(b.name);
}
