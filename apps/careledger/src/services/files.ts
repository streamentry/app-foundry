import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dumpRawRows, loadAll, replaceAll } from '../data/repository';
import { makeBackup, MAX_BACKUP_CHARS, parseBackup, toCSV, type Backup } from '../domain/index.ts';

async function shareFile(name: string, mimeType: string, content: string, title: string, uti: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: uti });
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareCSV(): Promise<number> {
  const all = await loadAll();
  await shareFile(`careledger-records-${stamp()}.csv`, 'text/csv', toCSV(all), 'Export CSV', 'public.comma-separated-values-text');
  return all.bills.length + all.expenses.length + all.tasks.length;
}

export async function shareBackup(): Promise<void> {
  const { settings, recipients, bills, expenses, tasks } = await loadAll();
  const backup = makeBackup({ settings, recipients, bills, expenses, tasks }, new Date());
  await shareFile(`careledger-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup, null, 2), 'Save CareLedger backup', 'public.json');
}

/** A raw table dump for when records cannot be opened. It is for safekeeping and support, not for restoring. */
export async function shareRawCopy(): Promise<void> {
  await shareFile(`careledger-raw-copy-${stamp()}.json`, 'application/json', await dumpRawRows(), 'Save raw copy', 'public.json');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  const size: unknown = file.size;
  if (typeof size !== 'number' || !Number.isFinite(size) || size < 0) throw new RangeError('That file could not be read.');
  if (size > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a CareLedger backup.');
  const text = await file.text();
  if (text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a CareLedger backup.');
  return parseBackup(text);
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
