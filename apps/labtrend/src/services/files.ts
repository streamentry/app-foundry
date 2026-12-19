import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dumpRawRows, getPreference, loadAll, replaceAll, setPreference } from '../data/repository';
import { dateKey, makeBackup, MAX_BACKUP_CHARS, parseBackup, toCSV, type Backup } from '../domain/index.ts';

/** Preference key holding the local date (YYYY-MM-DD) of the last backup file the owner shared. */
export const LAST_BACKUP_KEY = 'lastBackupOn';

async function shareFile(name: string, mimeType: string, content: string, title: string, uti: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: uti });
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareCSV(): Promise<number> {
  const all = await loadAll();
  await shareFile(`labtrend-results-${stamp()}.csv`, 'text/csv', toCSV(all), 'Export CSV', 'public.comma-separated-values-text');
  return all.results.length;
}

export async function shareBackup(): Promise<void> {
  const all = await loadAll();
  const backup = makeBackup(all, new Date());
  await shareFile(`labtrend-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup, null, 2), 'Save LabTrend backup', 'public.json');
  await setPreference(LAST_BACKUP_KEY, dateKey(new Date()));
}

/** The local date of the last backup file, or null if none has been saved since records were last replaced. */
export function getLastBackupOn(): Promise<string | null> {
  return getPreference(LAST_BACKUP_KEY);
}

/** A raw table dump for when records cannot be opened. It is for safekeeping and support, not for restoring. */
export async function shareRawCopy(): Promise<void> {
  await shareFile(`labtrend-raw-copy-${stamp()}.json`, 'application/json', await dumpRawRows(), 'Save raw copy', 'public.json');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a LabTrend backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
