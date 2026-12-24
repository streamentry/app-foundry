import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MAX_BACKUP_BYTES, backupCurrency, backupText, parseBackup } from '../domain/backup.ts';
import type { Currency } from '../domain/money.ts';
import { actionsCSV, batchesCSV } from '../domain/csv.ts';
import { dayOf } from '../domain/dates.ts';
import type { Shop } from '../domain/types.ts';

const EXPORT = 'shelfdue-';
const stamp = (): string => dayOf(Date.now());

/** Removes the copies made for sharing, so deleted records do not live on in the app's cache. */
export function clearExports(): void {
  for (const f of Paths.cache.list())
    if (f instanceof File && f.name.startsWith(EXPORT)) f.delete();
}

/** Opens the system share sheet. Nothing leaves the device unless the owner picks a destination. */
async function shareFile(
  name: string,
  mimeType: string,
  content: string,
  UTI: string,
): Promise<void> {
  if (!(await Sharing.isAvailableAsync()))
    throw new Error('File sharing is not available on this device.');
  clearExports();
  const file = new File(Paths.cache, `${EXPORT}${name}`);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: file.name, UTI });
}

const CSV = 'public.comma-separated-values-text';
export const shareBatches = (shop: Shop, decimals: 0 | 2): Promise<void> =>
  shareFile(`batches-${stamp()}.csv`, 'text/csv', batchesCSV(shop, decimals), CSV);
export const shareActions = (shop: Shop, decimals: 0 | 2): Promise<void> =>
  shareFile(`entries-${stamp()}.csv`, 'text/csv', actionsCSV(shop, decimals), CSV);
export const shareBackup = (shop: Shop, currency: Currency): Promise<void> =>
  shareFile(
    `backup-${stamp()}.json`,
    'application/json',
    backupText(shop, new Date(), currency),
    'public.json',
  );

/** iOS hands over a copy of the picked file, removed once read. On Android it is the owner's own file and is left alone. */
async function readPicked(file: File): Promise<string> {
  try {
    if ((file.size ?? 0) > MAX_BACKUP_BYTES)
      throw new RangeError('That file is too large to be a Shelfdue backup.');
    return await file.text();
  } finally {
    try {
      if (Platform.OS === 'ios' && file.exists) file.delete();
    } catch {
      // iOS empties that folder itself in time; a good backup is not refused because of it.
    }
  }
}

/** Validates the whole file before returning; null if the owner cancels. */
export async function pickBackup(): Promise<{ shop: Shop; currency: Currency | null } | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  // What is being replaced must not live on as an exported copy.
  clearExports();
  const raw = await readPicked(picked.result);
  return { shop: parseBackup(raw), currency: backupCurrency(raw) };
}
