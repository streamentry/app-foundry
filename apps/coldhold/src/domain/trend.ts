import { dateKey, type DateKey } from './dates.ts';
import { isOut, type Reading } from './readings.ts';
import { meanTenths } from './temperature.ts';
import type { HoldUnit } from './units.ts';

export interface TrendStats {
  readonly count: number;
  readonly low: number;
  readonly high: number;
  readonly mean: number;
  readonly outCount: number;
}

export function trendStats(readings: readonly Reading[]): TrendStats | null {
  if (readings.length === 0) return null;
  const tenths = readings.map((r) => r.tenths);
  return {
    count: tenths.length,
    low: tenths.reduce((a, b) => Math.min(a, b)),
    high: tenths.reduce((a, b) => Math.max(a, b)),
    mean: meanTenths(tenths),
    outCount: readings.filter((r) => isOut(r.status)).length,
  };
}

export interface ChartPoint { readonly id: string; readonly x: number; readonly y: number; readonly out: boolean }
export interface ChartModel {
  /** Points oldest first; x runs 0 (window start) to 1 (now), y runs 0 (top, warm) to 1 (bottom, cold). */
  readonly points: readonly ChartPoint[];
  /** The allowed band as top and bottom fractions of the plot; an open side reaches the edge. */
  readonly bandTop: number;
  readonly bandBottom: number;
  readonly lo: number;
  readonly hi: number;
}

const MIN_SPAN = 60;

/** Places readings between `from` and `to` on a plot that always shows the unit's limits. Null without readings or limits. */
export function chartModel(unit: Pick<HoldUnit, 'minTenths' | 'maxTenths'>, readings: readonly Reading[], from: number, to: number): ChartModel | null {
  const shown = readings.filter((r) => r.takenAt >= from && r.takenAt <= to).sort((a, b) => a.takenAt - b.takenAt);
  const limits = [unit.minTenths, unit.maxTenths].filter((v): v is number => v !== null);
  if (shown.length === 0 || limits.length === 0 || to <= from) return null;
  const values = [...shown.map((r) => r.tenths), ...limits];
  const min = values.reduce((a, b) => Math.min(a, b));
  const max = values.reduce((a, b) => Math.max(a, b));
  const pad = Math.max(Math.ceil((max - min) * 0.15), Math.ceil((MIN_SPAN - (max - min)) / 2), 10);
  const [lo, hi] = [min - pad, max + pad];
  const y = (tenths: number): number => (hi - tenths) / (hi - lo);
  return {
    points: shown.map((r) => ({ id: r.id, x: (r.takenAt - from) / (to - from), y: y(r.tenths), out: isOut(r.status) })),
    bandTop: unit.maxTenths === null ? 0 : y(unit.maxTenths),
    bandBottom: unit.minTenths === null ? 1 : y(unit.minTenths),
    lo,
    hi,
  };
}

/** Readings looked at for drift, how far they must have moved, and how close to the limit the last must be (tenths of °C). */
const DRIFT_READINGS = 5;
const DRIFT_MOVE = 10;
const DRIFT_NEAR = 15;

/**
 * Tenths a unit has crept towards its limit over its last five readings, or null. All five must be in range, the
 * newest must be the closest to the limit, and it must sit within 1.5 °C of it. It describes the numbers; it is
 * not a fault diagnosis.
 */
export function drift(unit: Pick<HoldUnit, 'kind' | 'minTenths' | 'maxTenths'>, newestFirst: readonly Reading[]): number | null {
  const recent = newestFirst.slice(0, DRIFT_READINGS);
  const limit = unit.kind === 'cold' ? unit.maxTenths : unit.minTenths;
  const [last] = recent;
  const first = recent[recent.length - 1];
  if (limit === null || !last || !first || recent.length < DRIFT_READINGS || recent.some((r) => isOut(r.status))) return null;
  const towards = unit.kind === 'cold' ? 1 : -1;
  const moved = (last.tenths - first.tenths) * towards;
  const closest = recent.every((r) => (last.tenths - r.tenths) * towards >= 0);
  return moved >= DRIFT_MOVE && closest && (limit - last.tenths) * towards <= DRIFT_NEAR ? moved : null;
}

/** Local dates with at least one reading, for "days covered" in a report. */
export function daysCovered(readings: readonly Reading[]): DateKey[] {
  return [...new Set(readings.map((r) => dateKey(new Date(r.takenAt))))].sort();
}
