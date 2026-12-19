/** When to suggest sharing a backup. Pure: callers pass the clock in. */

export const BACKUP_NUDGE_DAYS = 14;

const MS_PER_DAY = 86_400_000;

/** Whole days between a backup and now. Never negative (clock moved back). */
export function daysSince(lastBackupAt: number, now: number): number {
  return Math.max(0, Math.floor((now - lastBackupAt) / MS_PER_DAY));
}

/**
 * A backup is due only when there is something to back up and 14 days have passed since the last backup file was
 * made, or, with no backup yet, since the oldest visit was started (so a new user is not nudged on day one). A
 * timestamp in the future (clock moved back) is treated as not due rather than as overdue.
 */
export function backupDue(lastBackupAt: number | null, now: number, oldestVisitAt: number | null): boolean {
  if (oldestVisitAt === null) return false;
  const since = lastBackupAt ?? oldestVisitAt;
  if (since > now) return false;
  return now - since >= BACKUP_NUDGE_DAYS * MS_PER_DAY;
}

/** Start time of the oldest visit, or null when there are none. */
export function oldestVisitStart(visits: readonly { readonly startedAt: number }[]): number | null {
  return visits.reduce<number | null>((min, v) => (min === null || v.startedAt < min ? v.startedAt : min), null);
}
