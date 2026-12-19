import { en } from '../i18n/locales/en.ts';
import type { Strings } from '../i18n/types.ts';
import { dayNumber } from './dates.ts';

/** A backup file older than this many days is flagged as stale. */
export const STALE_AFTER_DAYS = 90;

export type BackupState = 'never' | 'recent' | 'stale';

export interface BackupAge {
  readonly state: BackupState;
  /** Whole days since the last backup file, never negative. Zero when there is none. */
  readonly days: number;
}

/** Returns the day number, or null for anything that is not a real calendar date key. */
function safeDayNumber(key: string): number | null {
  try {
    return dayNumber(key);
  } catch {
    // Malformed or unreadable stored values are treated as "no backup yet" by the caller.
    return null;
  }
}

/** How fresh the last backup file is. Pure UTC date arithmetic on `YYYY-MM-DD` keys. */
export function backupAge(lastOn: string | null, today: string): BackupAge {
  const last = lastOn === null ? null : safeDayNumber(lastOn);
  if (last === null) return { state: 'never', days: 0 };
  const days = Math.max(0, dayNumber(today) - last);
  return { state: days <= STALE_AFTER_DAYS ? 'recent' : 'stale', days };
}

/** The status sentence shown in Settings. `lastText` is the localised date of the last backup. */
export function backupWords(age: BackupAge, lastText: string, s: Strings = en): string {
  switch (age.state) {
    case 'never': return s.noBackupYet;
    case 'recent': return s.backupMade(lastText);
    case 'stale': return s.backupStale(STALE_AFTER_DAYS, lastText);
  }
}
