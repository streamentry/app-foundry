import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { listJobs, listLines, listPlanes, listPriceItems, getSettings, replaceAll } from '../data/repository';
import { makeBackup, parseBackup, type Backup } from '../domain/backup';
import { toCSV } from '../domain/csv';
import { summarizeJobs } from '../domain/summary';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

export async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
}

async function loadAll() {
  const [jobs, planes, lines, priceItems, settings] = await Promise.all([listJobs(), listPlanes(), listLines(), listPriceItems(), getSettings()]);
  return { jobs, planes, lines, priceItems, settings };
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareCSV(): Promise<number> {
  const { jobs, planes, lines } = await loadAll();
  await shareFile(`pitchsquare-jobs-${stamp()}.csv`, 'text/csv', toCSV(summarizeJobs(jobs, planes, lines)), 'Export jobs');
  return jobs.length;
}

export async function shareBackup(): Promise<void> {
  const data = await loadAll();
  await shareFile(`pitchsquare-backup-${stamp()}.json`, 'application/json', JSON.stringify(makeBackup(data, new Date()), null, 2), 'Save PitchSquare backup');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a PitchSquare backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current data will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
