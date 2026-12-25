import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dumpRawRows, loadAll, replaceAll, writeLastBackupAt } from '../data/repository';
import { makeBackup, MAX_BACKUP_CHARS, parseBackup, toCSV, type Backup } from '../domain/index.ts';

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

/** Best effort: the temporary export copy must not outlive the share sheet. */
export function removeQuietly(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // purgeExportCache removes anything left over on the next delete-all.
  }
}

/** Removes every export this app left in its cache (CSV, backup, raw copy, PDF). Called by delete-all. */
export function purgeExportCache(): void {
  const leftovers: File[] = [];
  for (const item of Paths.cache.list()) {
    if (item instanceof File && item.name.startsWith('parentlog-')) leftovers.push(item);
  }
  const printDir = new Directory(Paths.cache, 'Print');
  if (printDir.exists) for (const item of printDir.list()) if (item instanceof File && item.name.endsWith('.pdf')) leftovers.push(item);
  for (const f of leftovers) if (f.exists) f.delete();
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareCSV(): Promise<number> {
  const { entries, settings } = await loadAll();
  await shareFile(`parentlog-entries-${stamp()}.csv`, 'text/csv', toCSV(entries, settings), 'Export CSV', 'public.comma-separated-values-text');
  return entries.length;
}

export async function shareBackup(): Promise<void> {
  const { settings, counters, entries } = await loadAll();
  const backup = makeBackup({ settings, counters, entries }, new Date());
  await shareFile(`parentlog-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup, null, 2), 'Save ParentLog backup', 'public.json');
  try {
    await writeLastBackupAt(new Date().toISOString());
  } catch {
    // Bookkeeping only: a failed write must not report a saved backup as failed.
  }
}

/** A raw table dump for when records cannot be opened. It is for safekeeping and support, not for restoring. */
export async function shareRawCopy(): Promise<void> {
  await shareFile(`parentlog-raw-copy-${stamp()}.json`, 'application/json', await dumpRawRows(), 'Save raw copy', 'public.json');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a ParentLog backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
