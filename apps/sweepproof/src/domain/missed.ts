import { addDays, eachDate, hasWeekday, maxDate, minDate, weekdayOf } from './dates.ts';
import { visitCounts, visitStatus } from './visits.ts';
import type { DayState, Site, Visit } from './types.ts';

/** Dates (ascending) with a non-void visit for this site. */
function coveredDates(site: Site, visits: readonly Visit[]): Set<string> {
  const covered = new Set<string>();
  for (const v of visits) if (v.siteId === site.id && v.voidedAt === null) covered.add(v.date);
  return covered;
}

/** Expected dates in [from, to] that have already begun (on or before `today`) and count from the site's start. */
export function expectedDates(site: Site, from: string, to: string, today: string): string[] {
  return eachDate(maxDate(from, site.startDate), minDate(to, today)).filter((d) => hasWeekday(site.weekdays, weekdayOf(d)));
}

/**
 * Missed days: expected weekdays with no non-void visit. A day only counts as missed once it is over, so
 * `today` is never missed. Dates before the site's start date are ignored. Pure and deterministic.
 */
export function missedDays(site: Site, visits: readonly Visit[], from: string, to: string, today: string): string[] {
  const covered = coveredDates(site, visits);
  return expectedDates(site, from, minDate(to, addDays(today, -1)), today).filter((d) => !covered.has(d));
}

/** State of a site on one date, derived from the visits recorded for that date. */
export function dayState(site: Site, visits: readonly Visit[], date: string, today: string, now: number): DayState {
  const here = visits.filter((v) => v.siteId === site.id && v.date === date && v.voidedAt === null);
  if (here.length > 0) {
    const open = here.find((v) => v.endedAt === null);
    if (open) return visitStatus(open, now) === 'unfinished' ? 'unfinished' : 'inProgress';
    return here.some((v) => visitCounts(v).issues > 0) ? 'doneWithIssues' : 'done';
  }
  const expected = hasWeekday(site.weekdays, weekdayOf(date)) && date >= site.startDate;
  if (!expected) return 'notExpected';
  return date < today ? 'missed' : 'expected';
}

export interface SiteToday {
  readonly state: DayState;
  /** Missed expected days in the last seven days before today, ascending. */
  readonly recentMissed: readonly string[];
  readonly lastVisitDate: string | null;
}

/** What Home shows for one site. */
export function siteToday(site: Site, visits: readonly Visit[], today: string, now: number): SiteToday {
  const last = visits
    .filter((v) => v.siteId === site.id && v.voidedAt === null)
    .reduce<string | null>((best, v) => (best === null || v.date > best ? v.date : best), null);
  return {
    state: dayState(site, visits, today, today, now),
    recentMissed: missedDays(site, visits, addDays(today, -7), addDays(today, -1), today),
    lastVisitDate: last,
  };
}

/** Sites done out of sites expected today, for the progress ring. A site with a visit today counts as expected. */
export function todayProgress(states: readonly DayState[]): { done: number; total: number } {
  const relevant = states.filter((s) => s !== 'notExpected' && s !== 'missed');
  const done = relevant.filter((s) => s === 'done' || s === 'doneWithIssues').length;
  return { done, total: relevant.length };
}
