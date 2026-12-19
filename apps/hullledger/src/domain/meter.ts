/**
 * Engine-hour meter timeline. Hours are integer tenths so arithmetic is exact.
 *
 * A meter must never go backwards unless the owner confirms it was replaced or reset. At a
 * confirmed reset HullLedger keeps counting from the last reading before it (it assumes no
 * running time between the old meter's final reading and the new meter's first one).
 */
import type { DateKey } from './dates.ts';
import type { MeterReading, ServiceEntry, ServiceItem } from './vessel.ts';
import { MAX_TENTHS } from './vessel.ts';

export interface MeterPoint {
  readonly id: string;
  readonly date: DateKey;
  readonly tenths: number;
  readonly reset: boolean;
  readonly source: 'reading' | 'service';
}

export interface CumulativePoint extends MeterPoint {
  /** Continuous engine hours (tenths) across meter resets. */
  readonly cumulative: number;
}

const HOURS_GROUPED = /^\d{1,3}(,\d{3})*(\.\d)?$/;
const HOURS_PLAIN = /^\d+(\.\d)?$/;

/** Strict meter parsing: "1234", "1,234.5". One decimal place at most. Empty → null. */
export function parseHours(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!HOURS_GROUPED.test(raw) && !HOURS_PLAIN.test(raw))
    throw new RangeError('Enter hours like 1234 or 1,234.5');
  const [whole, frac = '0'] = raw.replace(/,/g, '').split('.') as [string, string?];
  const tenths = Number(whole) * 10 + Number(frac);
  if (!Number.isSafeInteger(tenths) || tenths > MAX_TENTHS)
    throw new RangeError('Engine hours must be 99,999.9 or less');
  return tenths;
}

export function formatHours(tenths: number | null): string {
  if (tenths === null) return '';
  const sign = tenths < 0 ? '-' : '';
  const abs = Math.abs(tenths);
  const whole = Math.floor(abs / 10)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${whole}.${abs % 10}`;
}

/** Date order; on the same day, a reset comes after ordinary readings, then by value. */
export function comparePoints(a: MeterPoint, b: MeterPoint): number {
  return (
    a.date.localeCompare(b.date) ||
    Number(a.reset) - Number(b.reset) ||
    a.tenths - b.tenths ||
    a.id.localeCompare(b.id)
  );
}

/** Every meter value known for a vessel: standalone readings plus service entries that noted hours. */
export function meterPoints(
  vesselId: string,
  readings: readonly MeterReading[],
  entries: readonly ServiceEntry[],
  items: readonly ServiceItem[],
): MeterPoint[] {
  const own = new Set(items.filter((i) => i.vesselId === vesselId).map((i) => i.id));
  const points: MeterPoint[] = [
    ...readings
      .filter((r) => r.vesselId === vesselId)
      .map((r) => ({
        id: r.id,
        date: r.date,
        tenths: r.tenths,
        reset: r.meterReset,
        source: 'reading' as const,
      })),
    ...entries
      .filter((e) => own.has(e.itemId) && e.tenths !== null)
      .map((e) => ({
        id: e.id,
        date: e.date,
        tenths: e.tenths ?? 0,
        reset: e.meterReset,
        source: 'service' as const,
      })),
  ];
  return points.sort(comparePoints);
}

export function cumulate(points: readonly MeterPoint[]): CumulativePoint[] {
  const sorted = [...points].sort(comparePoints);
  let offset = 0;
  let prev: number | null = null;
  return sorted.map((p) => {
    if (p.reset && prev !== null) offset += prev - p.tenths;
    prev = p.tenths;
    return { ...p, cumulative: p.tenths + offset };
  });
}

export interface MeterViolation {
  readonly point: MeterPoint;
  readonly previous: MeterPoint;
}

/** First place where an un-confirmed reading is lower than the one before it, or null. */
export function findViolation(points: readonly MeterPoint[]): MeterViolation | null {
  const sorted = [...points].sort(comparePoints);
  for (let i = 1; i < sorted.length; i++) {
    const point = sorted[i];
    const previous = sorted[i - 1];
    if (point && previous && !point.reset && point.tenths < previous.tenths)
      return { point, previous };
  }
  return null;
}

export type MeterCheck =
  | { readonly ok: true }
  /** Lower than an earlier reading: allowed only if the owner confirms a meter reset. */
  | { readonly ok: false; readonly kind: 'below-earlier'; readonly other: MeterPoint }
  /** Higher than a later reading: the date or value is likely wrong. */
  | { readonly ok: false; readonly kind: 'above-later'; readonly other: MeterPoint };

/** Checks a new or edited meter value (by id) against the rest of the vessel's timeline. */
export function checkMeter(
  existing: readonly MeterPoint[],
  candidate: {
    readonly id: string;
    readonly date: DateKey;
    readonly tenths: number;
    readonly reset: boolean;
  },
  source: MeterPoint['source'],
): MeterCheck {
  const others = existing.filter((p) => p.id !== candidate.id);
  const point: MeterPoint = { ...candidate, source };
  const violation = findViolation([...others, point]);
  if (!violation) return { ok: true };
  if (violation.point.id === candidate.id)
    return { ok: false, kind: 'below-earlier', other: violation.previous };
  if (violation.previous.id === candidate.id)
    return { ok: false, kind: 'above-later', other: violation.point };
  // A pre-existing inconsistency elsewhere (should not happen; restores are validated). Report the nearest point.
  return { ok: false, kind: 'above-later', other: violation.point };
}

/**
 * The meter value to offer when logging service: the last point in `comparePoints` order dated on or before
 * `date`, ignoring the entry being edited (`excludeId`). A reset point counts: it is the meter value at that time.
 */
export function meterSuggestion(
  points: readonly MeterPoint[],
  date: DateKey | null,
  excludeId: string,
): MeterPoint | null {
  if (date === null) return null;
  const eligible = points.filter((p) => p.id !== excludeId && p.date <= date).sort(comparePoints);
  return eligible[eligible.length - 1] ?? null;
}

export interface MeterState {
  /** Latest value shown on the meter, or null when nothing is recorded. */
  readonly display: number | null;
  readonly date: DateKey | null;
  readonly cumulative: number | null;
  readonly count: number;
}

export function meterState(points: readonly MeterPoint[]): MeterState {
  const cum = cumulate(points);
  const last = cum[cum.length - 1];
  return last
    ? { display: last.tenths, date: last.date, cumulative: last.cumulative, count: cum.length }
    : { display: null, date: null, cumulative: null, count: 0 };
}

/** Live feedback for a value being typed: how it sits against the rest of the timeline. */
export type MeterHint =
  | { readonly kind: 'first' }
  | { readonly kind: 'same'; readonly other: MeterPoint }
  | { readonly kind: 'since'; readonly deltaTenths: number; readonly other: MeterPoint }
  | { readonly kind: 'below-earlier'; readonly other: MeterPoint }
  | { readonly kind: 'above-later'; readonly other: MeterPoint };

/**
 * Compares a candidate value with its neighbours in the same order `checkMeter` uses (`comparePoints`), so the
 * hint always agrees with what saving will do. Does not block saving.
 */
export function meterHint(
  points: readonly MeterPoint[],
  candidate: { readonly id: string; readonly date: DateKey; readonly tenths: number; readonly reset?: boolean },
): MeterHint {
  const reset = candidate.reset ?? false;
  const point: MeterPoint = { id: candidate.id, date: candidate.date, tenths: candidate.tenths, reset, source: 'reading' };
  const sorted = [...points.filter((p) => p.id !== candidate.id), point].sort(comparePoints);
  const at = sorted.indexOf(point);
  const previous = sorted[at - 1];
  const next = sorted[at + 1];
  if (next && !next.reset && candidate.tenths > next.tenths) return { kind: 'above-later', other: next };
  if (previous === undefined) return { kind: 'first' };
  if (!reset && candidate.tenths < previous.tenths) return { kind: 'below-earlier', other: previous };
  if (candidate.tenths === previous.tenths) return { kind: 'same', other: previous };
  return { kind: 'since', deltaTenths: candidate.tenths - previous.tenths, other: previous };
}

/** The hint for form input: null while the date is missing or the hours text is empty or not a valid value. */
export function meterHintFor(
  points: readonly MeterPoint[],
  id: string,
  date: DateKey | null,
  hoursText: string,
  reset = false,
): MeterHint | null {
  if (!date) return null;
  let tenths: number | null;
  try {
    tenths = parseHours(hoursText);
  } catch {
    return null;
  }
  return tenths === null ? null : meterHint(points, { id, date, tenths, reset });
}

export function meterHintText(hint: MeterHint): string {
  switch (hint.kind) {
    case 'first':
      return 'First reading for this meter.';
    case 'same':
      return `Same as ${formatHours(hint.other.tenths)} h on ${hint.other.date}.`;
    case 'since':
      return `+${formatHours(hint.deltaTenths)} h since ${formatHours(hint.other.tenths)} h on ${hint.other.date}.`;
    case 'below-earlier':
      return `Lower than ${formatHours(hint.other.tenths)} h on ${hint.other.date}. Saving asks if the meter was reset.`;
    case 'above-later':
      return `Higher than ${formatHours(hint.other.tenths)} h on ${hint.other.date}, a later reading.`;
  }
}

export function meterHintIsWarning(hint: MeterHint): boolean {
  return hint.kind === 'below-earlier' || hint.kind === 'above-later';
}
