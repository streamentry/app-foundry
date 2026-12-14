/**
 * Recovery copy: the one local snapshot taken before a confirmed restore or delete-all.
 * Pure functions only, so the wording and the calendar-day age are testable without a device.
 */
import type { Backup } from './roster.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const MS_PER_DAY = 86_400_000;

/** Local calendar day as a whole number, so DST shifts never change the count. */
const localDay = (d: Date): number => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / MS_PER_DAY);

/** Nothing is worth snapshotting when there are no records to recover. */
export function shouldSnapshot(animals: readonly unknown[], events: readonly unknown[]): boolean {
  return animals.length > 0 || events.length > 0;
}

export function describeRecovery(b: Backup): string {
  return `${plural(b.animals.length, 'animal', 'animals')} and ${plural(b.events.length, 'log entry', 'log entries')}`;
}

/** Age in local calendar days, so a copy made at 23:50 is "yesterday" by 00:10. */
export function recoveryAge(exportedAt: string, now: Date): string {
  const exported = new Date(exportedAt);
  if (Number.isNaN(exported.getTime())) return 'made recently';
  const days = localDay(now) - localDay(exported);
  if (days <= 0) return 'made today';
  if (days === 1) return 'made yesterday';
  return `made ${days} days ago`;
}
