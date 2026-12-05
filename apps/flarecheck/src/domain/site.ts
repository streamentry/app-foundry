/** Sites and the inspection schedule derived from finished inspections. */
import { addDays, addMonths, assertDateKey, daysBetween, type DateKey } from './dates.ts';
import { cleanText } from './text.ts';
import {
  MAX_ADDRESS, MAX_INTERVAL_MONTHS, MAX_NAME, MAX_NOTE, MIN_INTERVAL_MONTHS,
  type Deficiency, type InspectionHead, type Site,
} from './types.ts';

/** Sites show as "due soon" this many days before the next date. A display threshold, not a rule. */
export const DUE_SOON_DAYS = 30;

export function makeSite(input: Site): Site {
  const months = input.intervalMonths;
  if (!Number.isInteger(months) || months < MIN_INTERVAL_MONTHS || months > MAX_INTERVAL_MONTHS) {
    throw new RangeError(`Inspection interval must be a whole number of months from ${MIN_INTERVAL_MONTHS} to ${MAX_INTERVAL_MONTHS}`);
  }
  return {
    id: cleanText(input.id, 80, 'Site id', true),
    name: cleanText(input.name, MAX_NAME, 'Site name', true),
    address: cleanText(input.address, MAX_ADDRESS, 'Address'),
    contact: cleanText(input.contact, MAX_NAME, 'Contact'),
    intervalMonths: months,
    notes: cleanText(input.notes, MAX_NOTE, 'Notes'),
  };
}

/** Parses the interval field strictly: digits only, 1 to 120. Returns null when empty or invalid. */
export function parseInterval(text: string): number | null {
  const t = text.trim();
  if (!/^\d{1,3}$/.test(t)) return null;
  const n = Number(t);
  return n >= MIN_INTERVAL_MONTHS && n <= MAX_INTERVAL_MONTHS ? n : null;
}

export type DueStatus = 'none' | 'overdue' | 'dueSoon' | 'scheduled';

export interface SiteDue {
  readonly status: DueStatus;
  readonly lastDate: DateKey | null;
  readonly nextDue: DateKey | null;
  /** Days until the next due date; negative when overdue; null with no finished inspection. */
  readonly daysLeft: number | null;
}

/** The finished inspection with the latest inspection date for a site (ties broken by finish date, then id). */
export function lastFinished(siteId: string, inspections: readonly InspectionHead[]): InspectionHead | null {
  let best: InspectionHead | null = null;
  for (const i of inspections) {
    if (i.siteId !== siteId || i.status !== 'finished') continue;
    if (!best || `${i.date}|${i.finishedOn ?? ''}|${i.id}` > `${best.date}|${best.finishedOn ?? ''}|${best.id}`) best = i;
  }
  return best;
}

export function siteDue(site: Site, inspections: readonly InspectionHead[], today: DateKey): SiteDue {
  const last = lastFinished(site.id, inspections);
  if (!last) return { status: 'none', lastDate: null, nextDue: null, daysLeft: null };
  const nextDue = addMonths(last.date, site.intervalMonths);
  const daysLeft = daysBetween(today, nextDue);
  const status: DueStatus = daysLeft < 0 ? 'overdue' : daysLeft <= DUE_SOON_DAYS ? 'dueSoon' : 'scheduled';
  return { status, lastDate: last.date, nextDue, daysLeft };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Status in words. Colour is never the only signal. */
export function describeDue(due: SiteDue): string {
  if (due.daysLeft === null || due.nextDue === null) return 'No inspection recorded yet';
  if (due.daysLeft < 0) return `Overdue by ${plural(-due.daysLeft, 'day', 'days')} (was due ${due.nextDue})`;
  if (due.daysLeft === 0) return `Due today (${due.nextDue})`;
  return `Due ${due.nextDue}, in ${plural(due.daysLeft, 'day', 'days')}`;
}

export const DUE_WORD: Readonly<Record<DueStatus, string>> = {
  none: 'NOT YET INSPECTED',
  overdue: 'OVERDUE',
  dueSoon: 'DUE SOON',
  scheduled: 'SCHEDULED',
};

export interface SiteSummary {
  readonly site: Site;
  readonly due: SiteDue;
  readonly openDeficiencies: number;
  readonly draft: InspectionHead | null;
}

const DUE_ORDER: Readonly<Record<DueStatus, number>> = { overdue: 0, dueSoon: 1, scheduled: 2, none: 3 };

/** Sites ordered by urgency: overdue, due soon, scheduled (soonest first), then never inspected. */
export function summarizeSites(
  sites: readonly Site[], inspections: readonly InspectionHead[], deficiencies: readonly Deficiency[], today: DateKey,
): SiteSummary[] {
  return sites
    .map((site) => ({
      site,
      due: siteDue(site, inspections, today),
      openDeficiencies: deficiencies.filter((d) => d.siteId === site.id && d.correctedOn === null).length,
      draft: inspections.filter((i) => i.siteId === site.id && i.status === 'draft').sort((a, b) => b.date.localeCompare(a.date))[0] ?? null,
    }))
    .sort((a, b) => DUE_ORDER[a.due.status] - DUE_ORDER[b.due.status]
      || (a.due.nextDue ?? '9999').localeCompare(b.due.nextDue ?? '9999')
      || a.site.name.localeCompare(b.site.name));
}

/** The date `leadDays` before the next due date, for reminder planning. */
export function dateBeforeDue(nextDue: DateKey, leadDays: number): DateKey {
  return addDays(assertDateKey(nextDue), -leadDays);
}
