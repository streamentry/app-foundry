import { assertDateKey, daysBetween, type DateKey } from './dates.ts';

/** Preference key holding the local date (YYYY-MM-DD) of the last backup file this device made. */
export const LAST_BACKUP_KEY = 'last-backup-made';

const NONE = 'No backup file made on this device yet.';

/** Plain-language age of the last backup file, relative to `today`. */
export function backupAgeText(stamp: string | null, today: DateKey): string {
  if (stamp === null) return NONE;
  let valid: DateKey;
  try {
    valid = assertDateKey(stamp);
  } catch {
    return NONE;
  }
  const days = daysBetween(valid, today);
  if (days <= 0) return `Last backup file made today (${valid}).`;
  if (days === 1) return `Last backup file made yesterday (${valid}).`;
  return `Last backup file made ${valid} · ${days} days ago.`;
}
