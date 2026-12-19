import { addMonths, dayNumber } from './dates.ts';
import type { MedEvent } from './medication.ts';
import { bandOf } from './trend.ts';
import type { Band, EventKind, Result, Span, Test } from './types.ts';

/** First day of the window for a span. "all" starts at the first result. */
export function windowStart(span: Span, today: string, firstDate: string | null): string {
  if (span === '3m') return addMonths(today, -3);
  if (span === '1y') return addMonths(today, -12);
  return firstDate !== null && firstDate < today ? firstDate : today;
}

export interface ChartPoint {
  readonly id: string;
  readonly date: string;
  /** 0 at the leading edge of the time axis, 1 at the trailing edge. */
  readonly x: number;
  /** 0 at the bottom of the value axis, 1 at the top. */
  readonly y: number;
  readonly mantissa: number;
  readonly unit: string;
  readonly band: Band;
  /** Consecutive results in one unit share a group; the line is broken between groups. */
  readonly group: number;
}

export interface UnitBreak { readonly x: number; readonly from: string; readonly to: string }
export interface ChartMarker { readonly x: number; readonly date: string; readonly kind: EventKind; readonly name: string }

export interface ChartModel {
  readonly start: string;
  readonly end: string;
  readonly points: readonly ChartPoint[];
  /** Pairs of point indexes to join with a line segment. */
  readonly segments: readonly (readonly [number, number])[];
  readonly breaks: readonly UnitBreak[];
  readonly markers: readonly ChartMarker[];
  readonly axisMin: number;
  readonly axisMax: number;
  readonly ticks: readonly number[];
  /** The user's range as fractions of the value axis, clipped to it, or null when it falls outside. */
  readonly band: { readonly from: number; readonly to: number } | null;
}

/** A value axis that always has room around the data. Never below 0, because values are not negative. */
export function valueAxis(min: number, max: number): { readonly axisMin: number; readonly axisMax: number; readonly ticks: readonly number[] } {
  const spread = max - min;
  const pad = spread > 0 ? Math.max(1, Math.round(spread * 0.15)) : Math.max(1, Math.round(max * 0.1));
  const axisMin = Math.max(0, min - pad);
  const axisMax = max + pad;
  return { axisMin, axisMax, ticks: [...new Set([axisMin, Math.round((axisMin + axisMax) / 2), axisMax])] };
}

function bandFractions(test: Test, axisMin: number, axisMax: number): { readonly from: number; readonly to: number } | null {
  if (test.low === null && test.high === null) return null;
  const low = test.low ?? axisMin;
  const high = test.high ?? axisMax;
  if (high < axisMin || low > axisMax) return null;
  const span = axisMax - axisMin;
  return { from: (Math.max(low, axisMin) - axisMin) / span, to: (Math.min(high, axisMax) - axisMin) / span };
}

export interface ChartInput {
  readonly test: Test;
  /** Results of this test only. */
  readonly results: readonly Result[];
  readonly events: readonly MedEvent[];
  readonly span: Span;
  readonly today: string;
}

/** Pure layout of a trend: positions as fractions, so the screen and the PDF draw the same chart. */
export function buildChart({ test, results, events, span, today }: ChartInput): ChartModel {
  const sorted = [...results].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  const start = windowStart(span, today, sorted[0]?.date ?? null);
  const lastDate = sorted[sorted.length - 1]?.date ?? today;
  const end = lastDate > today ? lastDate : today;
  const inWindow = sorted.filter((r) => r.date >= start && r.date <= end);
  const startDay = dayNumber(start);
  const range = dayNumber(end) - startDay;
  const xOf = (date: string): number => (range <= 0 ? 0.5 : (dayNumber(date) - startDay) / range);
  const values = inWindow.map((r) => r.mantissa);
  const axis = valueAxis(values.length ? Math.min(...values) : 0, values.length ? Math.max(...values) : 0);
  const axisSpan = axis.axisMax - axis.axisMin;
  let group = 0;
  const points: ChartPoint[] = inWindow.map((r, i) => {
    const previous = i > 0 ? inWindow[i - 1] : undefined;
    if (previous && previous.unit !== r.unit) group += 1;
    return { id: r.id, date: r.date, x: xOf(r.date), y: (r.mantissa - axis.axisMin) / axisSpan, mantissa: r.mantissa, unit: r.unit, band: bandOf(test, r), group };
  });
  const segments: [number, number][] = [];
  const breaks: UnitBreak[] = [];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    if (a.group === b.group) segments.push([i - 1, i]);
    else breaks.push({ x: b.x, from: a.unit, to: b.unit });
  }
  const markers = events.filter((e) => e.date >= start && e.date <= end).map((e) => ({ x: xOf(e.date), date: e.date, kind: e.kind, name: e.name }));
  return {
    start, end, points, segments, breaks, markers, axisMin: axis.axisMin, axisMax: axis.axisMax, ticks: axis.ticks,
    band: points.length ? bandFractions(test, axis.axisMin, axis.axisMax) : null,
  };
}

/**
 * The point just before the selected one in the same unit group, so the chart can ring the result it is compared
 * with. Null when nothing is selected, the id is unknown, or the selected point starts its group (first result or
 * first after a unit change: nothing comparable before it).
 */
export function previousPointId(model: ChartModel, selectedId: string | null): string | null {
  if (selectedId === null) return null;
  const i = model.points.findIndex((pt) => pt.id === selectedId);
  if (i <= 0) return null;
  const before = model.points[i - 1];
  const selected = model.points[i];
  return before !== undefined && selected !== undefined && before.group === selected.group ? before.id : null;
}
