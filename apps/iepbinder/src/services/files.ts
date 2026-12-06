import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dumpRawRows, loadAll, replaceAll } from '../data/repository';
import { dateKey, makeBackup, MAX_BACKUP_CHARS, parseBackup, toCSV, type Backup } from '../domain/index.ts';

async function shareFile(name: string, mimeType: string, content: string, title: string, uti: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  try {
    file.create({ overwrite: true });
    file.write(content);
    await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: uti });
  } finally {
    removeQuietly(file);
  }
}

function removeQuietly(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // Nothing more to do; the system clears the cache when space is needed.
  }
}

/** Removes any export, backup or PDF left in the cache (for example after an interrupted share). */
export function purgeExportFiles(): void {
  try {
    for (const entry of Paths.cache.list()) {
      if (entry instanceof File && /^(iepbinder-.*\.(csv|json)|.*\.pdf)$/i.test(entry.name)) removeQuietly(entry);
    }
  } catch {
    // The cache could not be listed; individual files are already removed after sharing.
  }
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareCSV(): Promise<number> {
  const all = await loadAll();
  await shareFile(`iepbinder-binder-${stamp()}.csv`, 'text/csv', toCSV(all), 'Export CSV', 'public.comma-separated-values-text');
  return all.meetings.length + all.incidents.length + all.claims.length;
}

export async function shareBackup(): Promise<void> {
  const backup = makeBackup(await loadAll(), new Date());
  await shareFile(`iepbinder-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup, null, 2), 'Save IEPBinder backup', 'public.json');
}

/** A raw table dump for when records cannot be opened. It is for safekeeping and support, not for restoring. */
export async function shareRawCopy(): Promise<void> {
  await shareFile(`iepbinder-raw-copy-${stamp()}.json`, 'application/json', await dumpRawRows(), 'Save raw copy', 'public.json');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be an IEPBinder backup.');
  return parseBackup(await file.text(), dateKey(new Date()));
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
