import { addDays, daysBetween, type DateKey } from './dates.ts';
import { PROCESS_LABELS, type Settings } from './types.ts';
import type { WelderContinuity } from './continuity.ts';

export interface PlannedReminder {
  readonly key: string;
  readonly on: DateKey;
  readonly title: string;
  readonly body: string;
  readonly welderId: string;
}

/**
 * Plans local reminders from the board: one `leadDays` before each lapse date and one on the last day of the
 * window. Already-lapsed processes get none (the board shows them). Pure, so it is unit tested.
 */
export function planReminders(board: readonly WelderContinuity[], settings: Settings, today: DateKey): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (const wc of board) {
    for (const pc of wc.processes) {
      if (pc.status === 'lapsed') continue;
      const process = PROCESS_LABELS[pc.qualification.process];
      const who = `${wc.welder.name} (${wc.welder.stamp})`;
      const id = pc.qualification.id;
      const lead = addDays(pc.lapseDate, -settings.leadDays);
      if (settings.leadDays > 0 && daysBetween(today, lead) >= 0) {
        out.push({
          key: `${id}-lead`, on: lead, welderId: wc.welder.id,
          title: `${process} continuity ends in ${settings.leadDays === 1 ? '1 day' : `${settings.leadDays} days`}`,
          body: `${who}: the window you set ends ${pc.lapseDate}. Logging an inspection with this process restarts it.`,
        });
      }
      out.push({
        key: `${id}-last`, on: pc.lapseDate, welderId: wc.welder.id,
        title: `${process} continuity: last day`,
        body: `${who}: the window you set ends today. Logging an inspection with this process restarts it.`,
      });
    }
  }
  return out.sort((a, b) => a.on.localeCompare(b.on) || a.key.localeCompare(b.key));
}
