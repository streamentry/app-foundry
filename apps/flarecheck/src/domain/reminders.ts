/** Plans local "inspection coming due" reminders from finished inspections. Pure: scheduling lives in services. */
import { daysBetween, type DateKey } from './dates.ts';
import { dateBeforeDue, siteDue } from './site.ts';
import type { InspectionHead, Site } from './types.ts';

/** Days before the due date to remind, and the due day itself. */
export const REMINDER_LEAD_DAYS = [14, 0] as const;

export interface PlannedReminder {
  readonly key: string;
  readonly on: DateKey;
  readonly siteId: string;
  readonly title: string;
  readonly body: string;
}

function leadText(lead: number): string {
  return lead === 0 ? 'today' : `in ${lead} days`;
}

export function planReminders(sites: readonly Site[], inspections: readonly InspectionHead[], today: DateKey): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (const site of sites) {
    const due = siteDue(site, inspections, today);
    if (due.nextDue === null) continue;
    for (const lead of REMINDER_LEAD_DAYS) {
      const on = dateBeforeDue(due.nextDue, lead);
      if (daysBetween(today, on) < 0) continue;
      out.push({
        key: `due-${lead}`, on, siteId: site.id,
        title: `${site.name}: inspection due ${leadText(lead)}`,
        body: `Based on your ${site.intervalMonths}-month interval, the next inspection is planned for ${due.nextDue}.`,
      });
    }
  }
  return out.sort((a, b) => a.on.localeCompare(b.on) || a.siteId.localeCompare(b.siteId));
}
