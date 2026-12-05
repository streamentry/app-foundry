import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  dueForAircraft, itemsToCSV, logToCSV, makeBackup, parseBackup, dateKey, type Backup,
} from '../domain';
import { listAircraft, listEntries, listItems, listReadings, replaceAll } from '../data/repository';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, {
    mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json',
  });
}

async function loadAll() {
  const [aircraft, items, entries, readings] = await Promise.all([listAircraft(), listItems(), listEntries(), listReadings()]);
  return { aircraft, items, entries, readings };
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. Returns the entry count. */
export async function shareLogCSV(): Promise<number> {
  const { aircraft, items, entries } = await loadAll();
  await shareFile(`taillog-maintenance-log-${stamp()}.csv`, 'text/csv', logToCSV(aircraft, items, entries), 'Export maintenance log');
  return entries.length;
}

/** Items with their computed due values as of today. Returns the item count. */
export async function shareItemsCSV(): Promise<number> {
  const { aircraft, items } = await loadAll();
  const today = dateKey(new Date());
  const dues = aircraft.flatMap((a) => dueForAircraft(a, items, today));
  await shareFile(`taillog-items-due-${stamp()}.csv`, 'text/csv', itemsToCSV(aircraft, dues), 'Export items and due dates');
  return items.length;
}

export async function shareBackup(): Promise<void> {
  const { aircraft, items, entries, readings } = await loadAll();
  await shareFile(
    `taillog-backup-${stamp()}.json`, 'application/json',
    JSON.stringify(makeBackup(aircraft, items, entries, readings, new Date()), null, 2), 'Save TailLog backup',
  );
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a TailLog backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
