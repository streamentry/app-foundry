import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { loadCollections } from '../data/repository';
import { dateKey, makeBackup, MAX_BACKUP_CHARS, parseBackup, toCSV, type Backup } from '../domain/index.ts';

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, {
    mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json',
  });
}

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareVisitsCSV(): Promise<number> {
  const { sites, visits } = await loadCollections();
  const now = Date.now();
  await shareFile(`sweepproof-visits-${dateKey(now)}.csv`, 'text/csv', toCSV(sites, visits, dateKey(now), now), 'Export visits');
  return visits.length;
}

export async function shareBackup(): Promise<void> {
  const data = await loadCollections();
  const body = JSON.stringify(makeBackup(data, new Date()), null, 2);
  await shareFile(`sweepproof-backup-${dateKey(Date.now())}.json`, 'application/json', body, 'Save SweepProof backup');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a SweepProof backup.');
  return parseBackup(await file.text());
}
