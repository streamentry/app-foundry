import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { listEntries, listSystems, replaceAll } from '../data/repository';
import { makeBackup, parseBackup, toCSV, type Backup } from '../domain/property';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
}

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareServiceCSV(): Promise<number> {
  const [systems, entries] = await Promise.all([listSystems(), listEntries()]);
  await shareFile('acrefolio-service-history.csv', 'text/csv', toCSV(systems, entries), 'Export service history');
  return entries.length;
}

export async function shareBackup(): Promise<void> {
  const [systems, entries] = await Promise.all([listSystems(), listEntries()]);
  const stamp = new Date().toISOString().slice(0, 10);
  await shareFile(`acrefolio-backup-${stamp}.json`, 'application/json', JSON.stringify(makeBackup(systems, entries, new Date()), null, 2), 'Save Acrefolio backup');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be an Acrefolio backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
