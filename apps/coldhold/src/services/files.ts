import { Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  listAllReadings, listItems, listUnits, loadCollections, readingsBetween, replaceAll, ticksBetween,
} from '../data/repository.ts';
import { makeBackup, parseBackup, type Backup } from '../domain/backup.ts';
import { readingsToCSV } from '../domain/csv.ts';
import { dayEndMs, dayStartMs, type DateKey } from '../domain/dates.ts';
import { buildTextSummary } from '../domain/log.ts';
import type { TempScale } from '../domain/temperature.ts';

const MAX_BACKUP_BYTES = 40 * 1024 * 1024;
const MAX_RANGE_ROWS = 60_000;

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, {
    mimeType,
    dialogTitle: title,
    UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json',
  });
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. Returns the reading count. */
export async function shareReadingsCSV(range: { from: DateKey; to: DateKey } | null): Promise<number> {
  const [units, readings] = await Promise.all([
    listUnits(),
    range ? readingsBetween(dayStartMs(range.from), dayEndMs(range.to), MAX_RANGE_ROWS) : listAllReadings(),
  ]);
  const label = range ? `${range.from}-to-${range.to}` : `all-${stamp()}`;
  await shareFile(`coldhold-readings-${label}.csv`, 'text/csv', readingsToCSV(units, readings), 'Export ColdHold readings');
  return readings.length;
}

/** Opens the share sheet with a plain-text summary for the date range. Returns the reading count in range. */
export async function shareTextSummary(from: DateKey, to: DateKey, scale: TempScale): Promise<number> {
  const [units, items, readings, ticks] = await Promise.all([
    listUnits(), listItems(), readingsBetween(dayStartMs(from), dayEndMs(to), MAX_RANGE_ROWS), ticksBetween(from, to),
  ]);
  const message = buildTextSummary({ from, to, units, readings, ticks, items, scale });
  await Share.share({ message, title: `ColdHold log ${from} to ${to}` });
  return readings.length;
}

export async function shareBackup(): Promise<void> {
  const data = await loadCollections();
  await shareFile(`coldhold-backup-${stamp()}.json`, 'application/json', JSON.stringify(makeBackup(data, new Date()), null, 2), 'Save ColdHold backup');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a ColdHold backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
