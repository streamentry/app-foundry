import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as SQLite from 'expo-sqlite';
import { DATABASE_NAME, getNextNumber, listInspections, listItems, listLines, listTombstones, loadSettings, replaceAll } from '../data/repository';
import { makeBackup, parseBackup, toCSV, type Backup } from '../domain/index.ts';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

export async function shareFile(name: string, mimeType: string, content: string, title: string, uti: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: uti });
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

async function loadAll() {
  const [settings, nextNumber, inspections, items, lines, tombstones] = await Promise.all([
    loadSettings(), getNextNumber(), listInspections(), listItems(), listLines(), listTombstones(),
  ]);
  return { settings, nextNumber, inspections, items, lines, tombstones };
}

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareInspectionsCSV(): Promise<number> {
  const a = await loadAll();
  await shareFile(`liftsheet-inspections-${stamp()}.csv`, 'text/csv', toCSV(a.inspections, a.items, a.lines, a.tombstones), 'Export inspections', 'public.comma-separated-values-text');
  return a.inspections.length;
}

export async function shareBackup(): Promise<void> {
  const a = await loadAll();
  const backup = makeBackup(a.settings, a.nextNumber, a.inspections, a.items, a.lines, a.tombstones, new Date());
  await shareFile(`liftsheet-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup, null, 2), 'Save LiftSheet backup', 'public.json');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if (typeof file.size !== 'number' || file.size > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a LiftSheet backup.');
  const text = await file.text();
  if (text.length > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a LiftSheet backup.');
  return parseBackup(text);
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}

/** Recovery: hands the unreadable database file to the share sheet so a copy can be kept before a reset. */
export async function shareDatabaseCopy(): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(SQLite.defaultDatabaseDirectory, DATABASE_NAME);
  if (!file.exists) throw new Error('There is no database file to copy.');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/octet-stream', dialogTitle: 'Save a copy of the records file' });
}
