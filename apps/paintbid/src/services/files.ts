import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { readSnapshot, replaceAll } from '../data/repository';
import { makeBackup, parseBackup, toCSV, type Backup } from '../domain/index.ts';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

export async function shareFile(name: string, mimeType: string, content: string, title: string, uti: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: uti });
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the painter picks a destination. */
export async function shareQuotesCSV(): Promise<number> {
  const { settings, quotes, tombstones } = await readSnapshot();
  await shareFile(`paintbid-quotes-${stamp()}.csv`, 'text/csv', toCSV(quotes, tombstones, settings.prefix), 'Export quotes', 'public.comma-separated-values-text');
  return quotes.length;
}

export async function shareBackup(): Promise<void> {
  const { settings, nextNumber, quotes, tombstones } = await readSnapshot();
  const backup = makeBackup(settings, nextNumber, quotes, tombstones, new Date());
  await shareFile(`paintbid-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup, null, 2), 'Save PaintBid backup', 'public.json');
}

/** Opens the system picker and validates the whole file. Returns null if the painter cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a PaintBid backup.');
  return parseBackup(await file.text());
}

/** Call only after the painter has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
