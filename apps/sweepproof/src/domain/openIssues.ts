import { addDays } from './dates.ts';
import type { Site, Visit } from './types.ts';

export interface OpenIssue {
  readonly visitId: string;
  readonly siteId: string;
  readonly siteName: string;
  readonly date: string;
  readonly areaName: string;
  readonly taskName: string;
  readonly note: string;
  readonly startedAt: number;
}

const MAX_WINDOW_DAYS = 366;

/**
 * Issue results (state 'issue') from non-void visits dated in [today - (days-1), today], newest visit first
 * (startedAt desc), then by result position. Visits whose site is not in `sites` are skipped. Pure.
 */
export function recentIssues(sites: readonly Site[], visits: readonly Visit[], today: string, days: number): OpenIssue[] {
  if (!Number.isInteger(days) || days < 1 || days > MAX_WINDOW_DAYS) {
    throw new RangeError(`days must be a whole number from 1 to ${MAX_WINDOW_DAYS}`);
  }
  const from = addDays(today, -(days - 1));
  const names = new Map(sites.map((s) => [s.id, s.name] as const));
  const inWindow = visits
    .filter((v) => v.voidedAt === null && v.date >= from && v.date <= today && names.has(v.siteId))
    .slice()
    .sort((a, b) => b.startedAt - a.startedAt);
  const out: OpenIssue[] = [];
  for (const v of inWindow) {
    const siteName = names.get(v.siteId) ?? '';
    for (const r of v.results.slice().sort((a, b) => a.position - b.position)) {
      if (r.state !== 'issue') continue;
      out.push({
        visitId: v.id, siteId: v.siteId, siteName, date: v.date, areaName: r.areaName,
        taskName: r.taskName, note: r.note, startedAt: v.startedAt,
      });
    }
  }
  return out;
}
