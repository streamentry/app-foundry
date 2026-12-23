/** What the person switched on under Settings, Reminders. Times are minutes after local midnight. */
export interface ReminderSettings {
  /** One notification when checks fall due, inside kitchen hours. */
  readonly checks: boolean;
  /** At most one follow-up every few days: an open recheck, a unit creeping to its limit, or a log gone quiet. */
  readonly followUps: boolean;
  /** One look back a week, when the week was logged. */
  readonly weekly: boolean;
  readonly openFrom: number;
  readonly openTo: number;
  /** Time of day for follow-ups and the weekly summary; null uses the time readings are usually taken. */
  readonly followUpAt: number | null;
}

export const DAY_MINUTES = 1440;
export const REMINDERS_OFF: ReminderSettings = { checks: false, followUps: false, weekly: false, openFrom: 480, openTo: 1320, followUpAt: null };
export const REMINDERS_ON: ReminderSettings = { ...REMINDERS_OFF, checks: true, followUps: true, weekly: true };

export const anyReminder = (s: ReminderSettings): boolean => s.checks || s.followUps || s.weekly;

const minuteOr = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < DAY_MINUTES ? value : fallback
);

/** Reads saved settings. Anything missing or unreadable falls back to off, so a bad value never sends a notification. */
export function parseReminderSettings(json: string | null): ReminderSettings {
  if (!json) return REMINDERS_OFF;
  try {
    const raw: unknown = JSON.parse(json);
    if (typeof raw !== 'object' || raw === null) return REMINDERS_OFF;
    const r = raw as Record<string, unknown>;
    return {
      checks: r.checks === true,
      followUps: r.followUps === true,
      weekly: r.weekly === true,
      openFrom: minuteOr(r.openFrom, REMINDERS_OFF.openFrom),
      openTo: minuteOr(r.openTo, REMINDERS_OFF.openTo),
      followUpAt: typeof r.followUpAt === 'number' ? minuteOr(r.followUpAt, 600) : null,
    };
  } catch {
    return REMINDERS_OFF;
  }
}
