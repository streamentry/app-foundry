/**
 * ScaleRota history views: care-log filtering and the weight series for the chart.
 * Pure functions only. They describe what the keeper logged and never interpret it.
 */
import { formatGrams, sortEvents, type CareLogEvent, type EventKind, type WeightEvent } from './roster.ts';

// ── Care-log filter ──────────────────────────────────────────────────────────

export type KindFilter = EventKind | 'all';

/** A count for every kind in EVENT_KINDS, zero included. */
export function countByKind(events: readonly CareLogEvent[]): Readonly<Record<EventKind, number>> {
  const counts: Record<EventKind, number> = { feed: 0, shed: 0, weight: 0, care: 0, note: 0 };
  for (const e of events) counts[e.kind] += 1;
  return counts;
}

/** Keeps input order (the log is already newest first). 'all' returns a new copy. */
export function filterByKind<T extends CareLogEvent>(events: readonly T[], filter: KindFilter): T[] {
  return filter === 'all' ? [...events] : events.filter((e) => e.kind === filter);
}

// ── Weight series ────────────────────────────────────────────────────────────

export interface WeightPoint {
  readonly date: string;
  readonly grams: number;
}

export interface WeightSeries {
  /** Oldest first. */
  readonly points: readonly WeightPoint[];
  readonly min: number;
  readonly max: number;
}

/** The last `limit` weigh-ins, oldest to newest. Null when there are fewer than two. */
export function weightSeries(events: readonly CareLogEvent[], limit = 12): WeightSeries | null {
  const weights = sortEvents(events.filter((e): e is WeightEvent => e.kind === 'weight'))
    .slice(0, limit)
    .reverse();
  if (weights.length < 2) return null;
  const grams = weights.map((w) => w.grams);
  return {
    points: weights.map((w) => ({ date: w.date, grams: w.grams })),
    min: Math.min(...grams),
    max: Math.max(...grams),
  };
}

export function describeSeries(s: WeightSeries): string {
  const latest = s.points[s.points.length - 1];
  const count = s.points.length;
  if (s.min === s.max) return `${count} weigh-ins, all ${formatGrams(s.min)}`;
  return `${count} weigh-ins from ${formatGrams(s.min)} to ${formatGrams(s.max)}, latest ${formatGrams(latest?.grams ?? s.max)}`;
}
