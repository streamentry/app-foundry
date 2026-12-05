/** Daily reminder time: stored as "HH:MM" (24-hour). */
export interface ReminderTime {
  readonly hour: number;
  readonly minute: number;
}

export const DEFAULT_REMINDER = '17:00';

export function parseReminderTime(value: string): ReminderTime | null {
  const m = /^(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  return hour <= 23 && minute <= 59 ? { hour, minute } : null;
}

export function formatReminderTime(t: ReminderTime): string {
  return `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`;
}
