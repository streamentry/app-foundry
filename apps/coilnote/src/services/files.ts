import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { listEquipment, listVisits, replaceAll } from '../data/repository';
import { makeBackup, parseBackup, toCSV, type Backup } from '../domain/backup';
import type { TempUnit } from '../domain/units';

const MAX_BACKUP_BYTES = 16 * 1024 * 1024;

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
}

async function loadAll() {
  const [equipment, visits] = await Promise.all([listEquipment(), listVisits()]);
  return { equipment, visits };
}

/** User-initiated only: nothing leaves the device unless the owner picks a destination. Returns the visit count. */
export async function shareReadingsCSV(unit: TempUnit): Promise<number> {
  const { equipment, visits } = await loadAll();
  const stamp = new Date().toISOString().slice(0, 10);
  await shareFile(`coilnote-readings-${stamp}.csv`, 'text/csv', toCSV(equipment, visits, unit), 'Export readings');
  return visits.length;
}

export async function shareBackup(): Promise<void> {
  const { equipment, visits } = await loadAll();
  const stamp = new Date().toISOString().slice(0, 10);
  await shareFile(`coilnote-backup-${stamp}.json`, 'application/json', JSON.stringify(makeBackup(equipment, visits, new Date()), null, 2), 'Save CoilNote backup');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a CoilNote backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
