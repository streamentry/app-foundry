import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dumpRawRows, loadAll, replaceAll } from '../data/repository';
import { backupJson, makeBackup, MAX_BACKUP_CHARS, parseBackup, toCSV, type Backup } from '../domain/index.ts';

async function shareFile(name: string, mimeType: string, content: string, title: string, uti: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  try {
    file.create({ overwrite: true });
    file.write(content);
    await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: uti });
  } finally {
    try { if (file.exists) file.delete(); } catch { /* the cache is cleared by the system anyway */ }
  }
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareCSV(): Promise<number> {
  const all = await loadAll();
  await shareFile(`sololedger-entries-${stamp()}.csv`, 'text/csv', toCSV({ fiscalStartMonth: all.settings.fiscalStartMonth, categories: all.categories, entries: all.entries }), 'Export CSV', 'public.comma-separated-values-text');
  return all.entries.length;
}

export async function shareBackup(): Promise<void> {
  const { settings, counters, rates, categories, entries, quarterEvents } = await loadAll();
  const backup = makeBackup({ settings, counters, rates, categories, entries, quarterEvents }, new Date());
  const json = backupJson(backup);
  await shareFile(`sololedger-backup-${stamp()}.json`, 'application/json', json, 'Save SoloLedger backup', 'public.json');
}

/** A raw table dump for when records cannot be opened. It is for safekeeping and support, not for restoring. */
export async function shareRawCopy(): Promise<void> {
  await shareFile(`sololedger-raw-copy-${stamp()}.json`, 'application/json', await dumpRawRows(), 'Save raw copy', 'public.json');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a SoloLedger backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
