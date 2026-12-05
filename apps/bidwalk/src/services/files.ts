import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { listBids, listTombstones, loadNextNumber, loadSettings, replaceAll } from '../data/repository';
import { makeBackup, parseBackup, toCSV, type ParsedBackup } from '../domain/index.ts';

const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

export async function shareFile(name: string, mimeType: string, content: string, title: string, uti: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: uti });
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareLinesCSV(): Promise<number> {
  const [bids, tombs] = await Promise.all([listBids(), listTombstones()]);
  await shareFile(`bidwalk-lines-${stamp()}.csv`, 'text/csv', toCSV(bids, tombs), 'Export lines', 'public.comma-separated-values-text');
  return bids.reduce((n, b) => n + b.rooms.reduce((m, r) => m + r.lines.length, 0), 0);
}

export async function shareBackup(): Promise<void> {
  const [settings, bids, tombs, next] = await Promise.all([loadSettings(), listBids(), listTombstones(), loadNextNumber()]);
  const backup = makeBackup(settings, bids, tombs, next, new Date());
  await shareFile(`bidwalk-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup, null, 2), 'Save BidWalk backup', 'public.json');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<ParsedBackup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a BidWalk backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: ParsedBackup): Promise<void> {
  await replaceAll(backup);
}
