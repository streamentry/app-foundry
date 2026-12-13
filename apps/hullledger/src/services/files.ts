import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getPreference, loadAll, replaceAll, setPreference } from '../data/repository';
import { LAST_BACKUP_KEY, dateKey, makeBackup, parseBackup, toCSV, type Backup } from '../domain';

const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
}

/** User-initiated only: nothing leaves the device unless the owner picks a destination. Returns the row count. */
export async function shareLedgerCSV(): Promise<number> {
  const records = await loadAll();
  const csv = toCSV(records);
  await shareFile('hullledger-ledger.csv', 'text/csv', csv, 'Export HullLedger records');
  return csv.split('\r\n').filter(Boolean).length - 1;
}

export async function shareBackup(): Promise<void> {
  const records = await loadAll();
  const now = new Date();
  const stamp = dateKey(now);
  await shareFile(`hullledger-backup-${stamp}.json`, 'application/json', JSON.stringify(makeBackup(records, now), null, 2), 'Save HullLedger backup');
  await setPreference(LAST_BACKUP_KEY, stamp);
}

/** Local date of the last backup file this device shared, or null if none. */
export async function lastBackupStamp(): Promise<string | null> {
  return getPreference(LAST_BACKUP_KEY);
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a HullLedger backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
