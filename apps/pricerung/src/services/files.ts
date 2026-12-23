import { Platform, Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dayKey } from '../domain/age.ts';
import { MAX_BACKUP_BYTES, backupText, parseBackup } from '../domain/backup.ts';
import { toCSV } from '../domain/csv.ts';
import type { Currency } from '../domain/money.ts';
import type { Book } from '../domain/types.ts';
import { behindSheet } from '../ui/backdrop.ts';

const EXPORT = 'pricerung-';
const stamp = (): string => dayKey(Date.now());

/** Removes the copies made for sharing, so a deleted price book does not live on in the app's cache. */
export function clearExports(): void {
  for (const f of Paths.cache.list()) if (f instanceof File && f.name.startsWith(EXPORT)) f.delete();
}

/** Opens the system share sheet. Nothing leaves the device unless the owner picks a destination. */
async function shareFile(name: string, mimeType: string, content: string, UTI: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  clearExports();
  const file = new File(Paths.cache, `${EXPORT}${name}`);
  file.create({ overwrite: true });
  file.write(content);
  await behindSheet(() => Sharing.shareAsync(file.uri, { mimeType, dialogTitle: file.name, UTI }));
}

export const shareCSV = (book: Book, c: Currency): Promise<void> =>
  shareFile(`prices-${stamp()}.csv`, 'text/csv', toCSV(book, c.code, c.decimals), 'public.comma-separated-values-text');

export const shareBackup = (book: Book, currency: string): Promise<void> =>
  shareFile(`backup-${stamp()}.json`, 'application/json', backupText(book, currency, new Date()), 'public.json');

/** iOS hands over a copy of the picked file, removed once read. On Android it is the owner's own file and is left alone. */
async function readPicked(file: File): Promise<string> {
  try {
    if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a Pricerung backup.');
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
export async function pickBackup(): Promise<{ book: Book; currency: string | null } | null> {
  const picked = await behindSheet(() => File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] }));
  if (picked.canceled) return null;
  // The book being replaced must not live on as an exported copy.
  clearExports();
  const text = await readPicked(picked.result);
  const book = parseBackup(text);
  const { currency } = JSON.parse(text) as { currency?: unknown };
  return { book, currency: typeof currency === 'string' ? currency : null };
}

/** True when the owner sent it somewhere (iOS); Android does not report a cancelled share. */
export async function shareText(message: string): Promise<boolean> {
  return (await behindSheet(() => Share.share({ message }))).action === Share.sharedAction;
}
