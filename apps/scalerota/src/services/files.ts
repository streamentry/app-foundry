import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { listAnimals, listEvents, replaceAll } from '../data/repository';
import { makeBackup, parseBackup, toCSV, type Backup } from '../domain/roster';
import { shouldSnapshot } from '../domain/recovery';

const MAX_BACKUP_BYTES = 20 * 1024 * 1024;
const RECOVERY_NAME = 'scalerota-recovery.json';

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
}

/** User-initiated only: nothing leaves the device unless the keeper picks a destination. */
export async function shareCareCSV(): Promise<number> {
  const [animals, events] = await Promise.all([listAnimals(), listEvents()]);
  await shareFile('scalerota-care-log.csv', 'text/csv', toCSV(animals, events), 'Export care log');
  return events.length;
}

export async function shareBackup(): Promise<void> {
  const [animals, events] = await Promise.all([listAnimals(), listEvents()]);
  const stamp = new Date().toISOString().slice(0, 10);
  await shareFile(`scalerota-backup-${stamp}.json`, 'application/json', JSON.stringify(makeBackup(animals, events, new Date()), null, 2), 'Save ScaleRota backup');
}

/** Opens the system picker and validates the whole file. Returns null if the keeper cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a ScaleRota backup.');
  return parseBackup(await file.text());
}

/** Call only after the keeper has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}

const recoveryFile = (): File => new File(Paths.document, RECOVERY_NAME);

/**
 * Writes the current records to the single recovery file before a confirmed restore or delete-all.
 * Returns false (and leaves any existing copy alone) when there is nothing to recover. Errors throw.
 */
export async function saveRecoveryCopy(): Promise<boolean> {
  const [animals, events] = await Promise.all([listAnimals(), listEvents()]);
  if (!shouldSnapshot(animals, events)) return false;
  const file = recoveryFile();
  file.create({ overwrite: true });
  file.write(JSON.stringify(makeBackup(animals, events, new Date())));
  return true;
}

/** Null when there is no recovery copy. A malformed file throws RangeError. */
export async function readRecoveryCopy(): Promise<Backup | null> {
  const file = recoveryFile();
  if (!file.exists) return null;
  return parseBackup(await file.text());
}

export async function discardRecoveryCopy(): Promise<void> {
  const file = recoveryFile();
  if (file.exists) file.delete();
}

/** Puts the recovery copy back and removes it. Nothing changes if the copy is missing or invalid. */
export async function undoFromRecoveryCopy(): Promise<void> {
  const unreadable = 'The recovery copy could not be read. Nothing was changed.';
  let backup: Backup | null;
  try {
    backup = await readRecoveryCopy();
  } catch {
    throw new RangeError(unreadable);
  }
  if (!backup) throw new RangeError(unreadable);
  await replaceAll(backup);
  await discardRecoveryCopy();
}
