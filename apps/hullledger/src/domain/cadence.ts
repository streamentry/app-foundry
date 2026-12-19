/**
 * Service cadence: how long an item ran between one logged service and the one before it.
 * Gaps are measured from the next-older entry of the same item, in days, whole calendar months
 * and (when both services noted engine hours) tenths of an engine hour.
 */
import { daysBetween, type DateKey } from './dates.ts';
import { formatHours } from './meter.ts';
import { plural } from './text.ts';
import { sortEntries } from './due.ts';
import type { ServiceEntry } from './vessel.ts';

export interface ServiceGap {
  readonly days: number;
  /** Engine hours run in tenths, or null when either service has no usable hour reading. */
  readonly tenths: number | null;
  readonly months: number;
}

/** Whole calendar months from `from` to `to`, not counting a month the day has not reached yet. */
export function wholeMonths(from: DateKey, to: DateKey): number {
  const [fy, fm, fd] = from.split('-').map(Number) as [number, number, number];
  const [ty, tm, td] = to.split('-').map(Number) as [number, number, number];
  const months = (ty - fy) * 12 + (tm - fm) - (td < fd ? 1 : 0);
  return Math.max(0, months);
}

/**
 * Gap for each entry that has an earlier service, keyed by entry id. The oldest entry has no gap.
 * Expects the entries of a single service item; the input array is not modified.
 */
export function serviceGaps(entries: readonly ServiceEntry[]): ReadonlyMap<string, ServiceGap> {
  const newestFirst = sortEntries(entries);
  const gaps = new Map<string, ServiceGap>();
  newestFirst.forEach((entry, index) => {
    const earlier = newestFirst[index + 1];
    if (!earlier) return;
    const hoursDiff =
      entry.tenths === null || earlier.tenths === null ? null : entry.tenths - earlier.tenths;
    const tenths =
      hoursDiff === null || hoursDiff < 0 || entry.meterReset ? null : hoursDiff;
    gaps.set(entry.id, {
      days: daysBetween(earlier.date, entry.date),
      tenths,
      months: wholeMonths(earlier.date, entry.date),
    });
  });
  return gaps;
}

/** Short cadence label, e.g. "+30 days · +1.5 h", "+2 months", or "Same day". */
export function gapText(g: ServiceGap): string {
  const span =
    g.days === 0
      ? 'Same day'
      : g.days < 60
        ? `+${plural(g.days, 'day')}`
        : `+${plural(g.months, 'month')}`;
  return g.tenths === null ? span : `${span} · +${formatHours(g.tenths)} h`;
}
