/** Reminder planning. Pure: the service turns the plan into local notifications. */
import { addDays, daysBetween, type DateKey } from './dates.ts';
import { nextDueDate } from './due.ts';
import type { Aircraft, MaintItem } from './types.ts';

export interface PlannedReminder {
  readonly key: string;
  readonly itemId: string;
  readonly aircraftId: string;
  /** The day the item enters DUE SOON; the notification fires on this day. */
  readonly on: DateKey;
  readonly title: string;
  readonly body: string;
}

/**
 * One reminder per calendar-based item, on the day it enters DUE SOON (its due date minus the aircraft's
 * days warning). Items that are already due soon or overdue are visible on the home screen and are skipped.
 * Hours-based limits cannot be dated in advance, so they never produce a reminder.
 */
export function planReminders(aircraft: readonly Aircraft[], items: readonly MaintItem[], today: DateKey): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (const plane of aircraft) {
    for (const item of items) {
      if (item.aircraftId !== plane.id || item.intervalMonths === null || item.lastDoneDate === null) continue;
      const due = nextDueDate(item.lastDoneDate, item.intervalMonths, item.endOfMonth);
      const on = addDays(due, -plane.leadDays);
      if (daysBetween(today, on) < 0) continue;
      out.push({
        key: `soon-${item.id}`,
        itemId: item.id,
        aircraftId: plane.id,
        on,
        title: `${plane.tail}: ${item.name} due soon`,
        body: `By your own interval this is due ${due}. Check your records and talk to your mechanic.`,
      });
    }
  }
  return out.sort((a, b) => a.on.localeCompare(b.on) || a.key.localeCompare(b.key));
}
