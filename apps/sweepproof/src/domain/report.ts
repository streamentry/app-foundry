import { expectedDates, missedDays } from './missed.ts';
import { visitCounts, visitStatus } from './visits.ts';
import { REPORT_DISCLAIMER, SKIP_REASON_LABEL, SKIP_REASONS, type Site, type SkipReason, type Visit, type VisitStatus } from './types.ts';

export interface ReportVisitRow {
  readonly visitId: string;
  readonly date: string;
  readonly cleaner: string;
  readonly startedAt: number;
  readonly endedAt: number | null;
  readonly durationMinutes: number | null;
  readonly status: VisitStatus;
  readonly done: number;
  readonly skipped: number;
  readonly issues: number;
  readonly notMarked: number;
  readonly addenda: number;
}

export interface ReportIssueRow {
  readonly date: string;
  readonly area: string;
  readonly task: string;
  readonly note: string;
}

export interface SiteSummary {
  readonly site: Site;
  readonly from: string;
  readonly to: string;
  readonly expectedDays: number;
  readonly visitCount: number;
  readonly missedDates: readonly string[];
  readonly issueCount: number;
  readonly skippedCount: number;
  readonly skippedByReason: Readonly<Record<SkipReason, number>>;
  readonly voidedCount: number;
  readonly totalMinutes: number;
  readonly visits: readonly ReportVisitRow[];
  readonly issues: readonly ReportIssueRow[];
}

const zeroReasons = (): Record<SkipReason, number> => ({ noAccess: 0, supplies: 0, time: 0, clientRequest: 0, other: 0 });

/** Counts for one site over [from, to]. Void visits are listed only as a count. Pure. */
export function summarizeSite(site: Site, visits: readonly Visit[], from: string, to: string, today: string, now: number): SiteSummary {
  const inRange = visits.filter((v) => v.siteId === site.id && v.date >= from && v.date <= to);
  const live = inRange.filter((v) => v.voidedAt === null).sort((a, b) => a.startedAt - b.startedAt);
  const skippedByReason = zeroReasons();
  const issues: ReportIssueRow[] = [];
  let totalMinutes = 0;
  const rows = live.map<ReportVisitRow>((v) => {
    const c = visitCounts(v);
    totalMinutes += v.durationMinutes ?? 0;
    for (const r of v.results) {
      if (r.state === 'skipped' && r.skipReason) skippedByReason[r.skipReason] += 1;
      if (r.state === 'issue') issues.push({ date: v.date, area: r.areaName, task: r.taskName, note: r.note });
    }
    return {
      visitId: v.id, date: v.date, cleaner: v.cleaner, startedAt: v.startedAt, endedAt: v.endedAt,
      durationMinutes: v.durationMinutes, status: visitStatus(v, now), done: c.done, skipped: c.skipped,
      issues: c.issues, notMarked: c.pending, addenda: v.addenda.length,
    };
  });
  return {
    site, from, to,
    expectedDays: expectedDates(site, from, to, today).length,
    visitCount: live.length,
    missedDates: missedDays(site, visits, from, to, today),
    issueCount: issues.length,
    skippedCount: SKIP_REASONS.reduce((n, r) => n + skippedByReason[r], 0),
    skippedByReason,
    voidedCount: inRange.length - live.length,
    totalMinutes,
    visits: rows,
    issues,
  };
}

export interface TextFormat {
  readonly date: (key: string) => string;
  readonly duration: (minutes: number) => string;
}

/** Plain-text summary for sms or mail. Uses only counts from the record and the standard disclaimer. */
export function textSummary(s: SiteSummary, business: string, fmt: TextFormat): string {
  const reasons = SKIP_REASONS.filter((r) => s.skippedByReason[r] > 0)
    .map((r) => `${SKIP_REASON_LABEL[r]} ${s.skippedByReason[r]}`).join(', ');
  const lines = [
    `${s.site.name}: ${fmt.date(s.from)} to ${fmt.date(s.to)}`,
    business ? `From ${business}` : '',
    `Expected days: ${s.expectedDays}`,
    `Visits logged: ${s.visitCount} (${fmt.duration(s.totalMinutes)} total)`,
    `Missed days: ${s.missedDates.length}${s.missedDates.length ? ` (${s.missedDates.map(fmt.date).join(', ')})` : ''}`,
    `Issues noted: ${s.issueCount}`,
    `Tasks skipped: ${s.skippedCount}${reasons ? ` (${reasons})` : ''}`,
    REPORT_DISCLAIMER,
  ];
  return lines.filter((l) => l !== '').join('\n');
}

const HTML_ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes every character that can change HTML structure. Use on each interpolated string. */
export const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c);
