/**
 * CertOak restore preview: the plain-English summary shown before a backup replaces this device's records.
 * Pure functions only. No runtime imports, so it can be tested directly.
 */

export interface RecordCounts {
  readonly certifications: number;
  readonly cycles: number;
  readonly entries: number;
}

export interface RestoreBackupShape {
  readonly exportedAt: string;
  readonly certifications: readonly unknown[];
  readonly cycles: readonly unknown[];
  readonly entries: readonly unknown[];
}

export interface RestorePreview {
  readonly message: string;
  readonly fewerEntries: boolean;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function countsText(c: RecordCounts): string {
  return [
    plural(c.certifications, 'certification', 'certifications'),
    plural(c.cycles, 'cycle', 'cycles'),
    plural(c.entries, 'credit entry', 'credit entries'),
  ].join(', ');
}

/** '2026-12-04T10:20:30.000Z' → '4 December 2026'. Returns null when the date part is missing or impossible. */
function spokenBackupDate(exportedAt: string): string | null {
  const key = exportedAt.slice(0, 10);
  if (!DATE_KEY_RE.test(key)) return null;
  const y = Number(key.slice(0, 4));
  const mo = Number(key.slice(5, 7));
  const d = Number(key.slice(8, 10));
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return null;
  return `${d} ${MONTHS[mo - 1]} ${y}`;
}

export function restorePreview(current: RecordCounts, backup: RestoreBackupShape): RestorePreview {
  const date = spokenBackupDate(backup.exportedAt);
  const heading = date ? `Backup saved ${date}: ` : 'Backup, date unknown: ';
  const backupCounts: RecordCounts = {
    certifications: backup.certifications.length,
    cycles: backup.cycles.length,
    entries: backup.entries.length,
  };
  const fewerEntries = backupCounts.entries < current.entries;
  const warning = fewerEntries ? 'This backup has fewer credit entries than this device.\n' : '';
  const message = `${heading}${countsText(backupCounts)}.\n`
    + `On this device now: ${countsText(current)}.\n`
    + `${warning}Everything on this device will be replaced. This cannot be undone.`;
  return { message, fewerEntries };
}
