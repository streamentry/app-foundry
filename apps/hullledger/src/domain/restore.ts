/** What "Restore backup" will show before it replaces everything on this device. */
import { daysBetween, dateKey, type DateKey } from './dates.ts';
import type { Backup } from './exporting.ts';
import type { Records } from './due.ts';
import { plural } from './text.ts';

export interface RestoreLoss {
  readonly noun: string;
  readonly count: number;
}

export interface RestorePreview {
  readonly madeOn: DateKey | null;
  readonly ageDays: number | null;
  readonly losses: readonly RestoreLoss[];
}

type Counted = keyof Records;

const LOSS_NOUNS: readonly { readonly key: Counted; readonly noun: string }[] = [
  { key: 'vessels', noun: 'vessel' },
  { key: 'items', noun: 'service item' },
  { key: 'entries', noun: 'logged service' },
  { key: 'readings', noun: 'meter reading' },
  { key: 'equipment', noun: 'equipment date' },
  { key: 'checklist', noun: 'launch-prep line' },
];

/** Compares the backup with what this device holds now. Records only the device has would be lost. */
export function restorePreview(backup: Backup, current: Records, today: DateKey): RestorePreview {
  const made = new Date(backup.exportedAt);
  if (Number.isNaN(made.getTime())) return { madeOn: null, ageDays: null, losses: lossesFor(backup, current) };
  const madeOn = dateKey(made);
  const ageDays = Math.max(0, daysBetween(madeOn, today));
  return { madeOn, ageDays, losses: lossesFor(backup, current) };
}

function lossesFor(backup: Backup, current: Records): RestoreLoss[] {
  const losses: RestoreLoss[] = [];
  for (const { key, noun } of LOSS_NOUNS) {
    const extra = current[key].length - backup[key].length;
    if (extra > 0) losses.push({ noun, count: extra });
  }
  return losses;
}

function ageText(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

function joinWords(parts: readonly string[]): string {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** Plain-language confirmation text for the restore dialog. */
export function restoreMessage(backup: Backup, preview: RestorePreview): string {
  const sentences: string[] = [];
  sentences.push(
    preview.madeOn === null || preview.ageDays === null
      ? 'Backup date unknown.'
      : `Backup made ${preview.madeOn} (${ageText(preview.ageDays)}).`,
  );
  sentences.push(
    `It has ${plural(backup.vessels.length, 'vessel')}, ${plural(backup.entries.length, 'logged service')}, ${plural(backup.readings.length, 'meter reading')} and ${plural(backup.equipment.length, 'equipment date')}.`,
  );
  if (preview.losses.length > 0) {
    const list = joinWords(preview.losses.map((l) => plural(l.count, l.noun)));
    sentences.push(`This device has ${list} more than the backup.`);
  }
  sentences.push('Everything currently in HullLedger will be replaced. This cannot be undone.');
  return sentences.join(' ');
}
