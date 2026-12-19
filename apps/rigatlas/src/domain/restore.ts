/**
 * Restore preview: says what a backup holds and how it compares with this device before the
 * owner confirms a replace. States counts as facts; never claims that anything will be lost.
 */
import { dateKey, daysBetween, type DateKey } from './rig.ts';
import { describeBackup, type RecordSet } from './records.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

const CATEGORIES: readonly { readonly key: keyof RecordSet; readonly one: string; readonly many: string }[] = [
  { key: 'rigs', one: 'rig', many: 'rigs' },
  { key: 'components', one: 'component', many: 'components' },
  { key: 'entries', one: 'service entry', many: 'service entries' },
  { key: 'readings', one: 'meter reading', many: 'meter readings' },
  { key: 'checklist', one: 'checklist item', many: 'checklist items' },
];

/** '2026-12-03' becomes '3 Dec 2026'. */
function humanDate(key: DateKey): string {
  const [year, month, day] = key.split('-').map(Number);
  return `${day} ${MONTHS[(month ?? 1) - 1]} ${year}`;
}

function ageText(days: number): string {
  if (days <= 0) return ' (today)';
  if (days === 1) return ' (yesterday)';
  return ` (${days} days ago)`;
}

function madeText(exportedAt: string, today: DateKey): string {
  const when = new Date(exportedAt);
  if (Number.isNaN(when.getTime())) return 'Its date is unknown.';
  const key = dateKey(when);
  return `It was made ${humanDate(key)}${ageText(daysBetween(key, today))}.`;
}

function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Lists categories where this device holds more records than the backup. */
function moreOnDevice(backup: RecordSet, current: RecordSet): string[] {
  return CATEGORIES.flatMap((c) => {
    const extra = current[c.key].length - backup[c.key].length;
    if (extra <= 0) return [];
    return [`${extra} more ${extra === 1 ? c.one : c.many}`];
  });
}

export function restorePreview(backup: RecordSet & { readonly exportedAt: string }, current: RecordSet, today: DateKey): string {
  const lines = [`This backup has ${describeBackup(backup)}.`, madeText(backup.exportedAt, today)];
  const extra = moreOnDevice(backup, current);
  if (extra.length > 0) lines.push(`This device has ${joinList(extra)} than the backup.`);
  lines.push('Everything currently in RigAtlas will be replaced. This cannot be undone.');
  return lines.join(' ');
}
