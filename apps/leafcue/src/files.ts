import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MAX_BACKUP_BYTES, makeBackup, parseBackup } from './backup.ts';
import type { Plant } from './domain.ts';

/** User-initiated only: a backup leaves the device only when the owner picks a destination in the share sheet. */
export async function shareBackup(plants: readonly Plant[]): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const stamp = new Date().toISOString().slice(0, 10);
  const file = new File(Paths.cache, `leafcue-backup-${stamp}.json`);
  file.create({ overwrite: true });
  file.write(JSON.stringify(makeBackup(plants, new Date()), null, 2));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save Leafcue backup', UTI: 'public.json' });
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Plant[] | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a Leafcue backup.');
  return parseBackup(await file.text());
}
