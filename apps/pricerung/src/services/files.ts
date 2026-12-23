import { Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dayKey } from '../domain/age.ts';
import { makeBackup, parseBackup } from '../domain/backup.ts';
import { toCSV } from '../domain/csv.ts';
import type { Currency } from '../domain/money.ts';
import type { Book } from '../domain/types.ts';

const MAX_BYTES = 20 * 1024 * 1024;
const stamp = (): string => dayKey(Date.now());

/** Opens the system share sheet. Nothing leaves the device unless the owner picks a destination. */
async function shareFile(name: string, mimeType: string, content: string, UTI: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name, UTI });
}

export const shareCSV = (book: Book, c: Currency): Promise<void> =>
  shareFile(`pricerung-prices-${stamp()}.csv`, 'text/csv', toCSV(book, c.code, c.decimals), 'public.comma-separated-values-text');

export const shareBackup = (book: Book, currency: string): Promise<void> =>
  shareFile(`pricerung-backup-${stamp()}.json`, 'application/json', JSON.stringify({ ...makeBackup(book, new Date()), currency }, null, 2), 'public.json');

/** Validates the whole file before returning; null if the owner cancels. */
export async function pickBackup(): Promise<{ book: Book; currency: string | null } | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  if ((picked.result.size ?? 0) > MAX_BYTES) throw new RangeError('That file is too large to be a Pricerung backup.');
  const text = await picked.result.text();
  const book = parseBackup(text);
  const { currency } = JSON.parse(text) as { currency?: unknown };
  return { book, currency: typeof currency === 'string' ? currency : null };
}

/** True when the owner sent it somewhere (iOS); Android does not report a cancelled share. */
export async function shareText(message: string): Promise<boolean> {
  return (await Share.share({ message })).action === Share.sharedAction;
}
