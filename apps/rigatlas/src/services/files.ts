import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { loadAll, replaceAll, setPreference } from '../data/repository';
import { makeBackup, parseBackup, toCSV, type Backup } from '../domain/records';
import { dateKey } from '../domain/rig';
import { LAST_BACKUP_KEY } from '../domain/backup-age';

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
  const all = await loadAll();
  await shareFile('rigatlas-service-history.csv', 'text/csv', toCSV(all.rigs, all.components, all.entries), 'Export service history');
  return all.entries.length;
}

/** Returns the local date stamp of the backup once the share sheet closes without an error. */
export async function shareBackup(): Promise<string> {
  const all = await loadAll();
  const now = new Date();
  const stamp = dateKey(now);
  await shareFile(`rigatlas-backup-${stamp}.json`, 'application/json', JSON.stringify(makeBackup(all, now), null, 2), 'Save RigAtlas backup');
  await setPreference(LAST_BACKUP_KEY, stamp);
  return stamp;
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a RigAtlas backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
