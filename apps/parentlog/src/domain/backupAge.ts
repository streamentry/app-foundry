export interface BackupAge {
  readonly words: string;
  readonly stale: boolean;
}

export const BACKUP_STALE_DAYS = 30;

const MS_DAY = 86_400_000;

/** Describes how long ago the last backup file was made. An unparsable timestamp counts as no backup. */
export function backupAge(lastIso: string | null, nowIso: string, entryCount: number): BackupAge {
  const now = Date.parse(nowIso);
  if (Number.isNaN(now)) throw new RangeError('The current time must be a valid timestamp');
  const last = lastIso === null ? Number.NaN : Date.parse(lastIso);
  if (Number.isNaN(last)) {
    return { words: 'No backup file yet', stale: entryCount > 0 };
  }
  const days = Math.max(0, Math.floor((now - last) / MS_DAY));
  const words = days === 0
    ? 'Backup file made today'
    : days === 1
      ? 'Backup file made yesterday'
      : `Backup file made ${days} days ago`;
  return { words, stale: entryCount > 0 && days > BACKUP_STALE_DAYS };
}
