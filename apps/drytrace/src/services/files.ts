import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  listEquipment, listJobs, listPoints, listReadings, listRooms, replaceAll,
} from '../data/repository';
import { makeBackup, parseBackup, type Backup, type Collection } from '../domain/backup';
import { equipmentCSV, readingsCSV } from '../domain/csv';
import { dateKey } from '../domain/dates';

const MAX_BACKUP_BYTES = 25 * 1024 * 1024;

export async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
}

export async function loadAll(): Promise<Collection> {
  const [jobs, rooms, points, readings, equipment] = await Promise.all([
    listJobs(), listRooms(), listPoints(), listReadings(), listEquipment(),
  ]);
  return { jobs, rooms, points, readings, equipment };
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the user picks a destination. Returns the row count. */
export async function shareReadingsCSV(jobId?: string): Promise<number> {
  const all = await loadAll();
  const data = jobId ? { ...all, jobs: all.jobs.filter((j) => j.id === jobId) } : all;
  const csv = readingsCSV(data);
  await shareFile(`drytrace-drying-log-${stamp()}.csv`, 'text/csv', csv, 'Export drying log');
  return csv.split('\r\n').length - 2;
}

export async function shareEquipmentCSV(jobId?: string): Promise<number> {
  const all = await loadAll();
  const data = jobId ? { ...all, jobs: all.jobs.filter((j) => j.id === jobId) } : all;
  const csv = equipmentCSV(data, dateKey(new Date()));
  await shareFile(`drytrace-equipment-log-${stamp()}.csv`, 'text/csv', csv, 'Export equipment log');
  return csv.split('\r\n').length - 2;
}

export async function shareBackup(): Promise<void> {
  const data = await loadAll();
  await shareFile(`drytrace-backup-${stamp()}.json`, 'application/json', JSON.stringify(makeBackup(data, new Date()), null, 2), 'Save DryTrace backup');
}

/** Opens the system picker and validates the whole file. Returns null if the user cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a DryTrace backup.');
  return parseBackup(await file.text());
}

/** Call only after the user has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
