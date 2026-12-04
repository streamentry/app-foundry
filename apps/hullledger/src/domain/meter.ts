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
