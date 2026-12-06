import { addDays, maxDate } from './dates.ts';
import { missedDays } from './missed.ts';
import type { Site, Visit } from './types.ts';

export type HistoryEntry =
  | { readonly kind: 'visit'; readonly key: string; readonly date: string; readonly visit: Visit }
  | { readonly kind: 'missed'; readonly key: string; readonly date: string };

/** Longest look-back for derived missed days, to keep the list bounded. */
export const HISTORY_DAYS = 1095;

/**
 * A site's history, newest first: every visit (void ones included) and every derived missed day.
 * Missed days are never hidden. On one date, the missed marker only appears if no live visit covers it.
 */
export function historyEntries(site: Site, visits: readonly Visit[], today: string): HistoryEntry[] {
  const own = visits.filter((v) => v.siteId === site.id);
  const entries: HistoryEntry[] = own.map((visit) => ({ kind: 'visit', key: visit.id, date: visit.date, visit }));
  const from = maxDate(site.startDate, addDays(today, -HISTORY_DAYS));
  for (const date of missedDays(site, own, from, addDays(today, -1), today)) entries.push({ kind: 'missed', key: `missed-${date}`, date });
  return entries.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    const at = a.kind === 'visit' ? a.visit.startedAt : 0;
    const bt = b.kind === 'visit' ? b.visit.startedAt : 0;
    return bt - at;
  });
}
