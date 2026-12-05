import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { listChangeOrders, listProjects, listTombstones, loadSettings, replaceAll } from '../data/repository';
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

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareChangeOrdersCSV(): Promise<number> {
  const [projects, cos, tombs] = await Promise.all([listProjects(), listChangeOrders(), listTombstones()]);
  await shareFile(`changeslip-change-orders-${stamp()}.csv`, 'text/csv', toCSV(projects, cos, tombs), 'Export change orders', 'public.comma-separated-values-text');
  return cos.length;
}

export async function shareBackup(): Promise<void> {
  const [settings, projects, cos, tombs] = await Promise.all([loadSettings(), listProjects(), listChangeOrders(), listTombstones()]);
  const backup = makeBackup(settings, projects, cos, tombs, new Date());
  await shareFile(`changeslip-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup, null, 2), 'Save ChangeSlip backup', 'public.json');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a ChangeSlip backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
