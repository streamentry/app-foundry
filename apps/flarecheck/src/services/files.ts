import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  listAllInspections, listAllResults, listDeficiencies, listSites, listTemplates, replaceAll,
} from '../data/repository';
import { makeBackup, parseBackup, type Backup } from '../domain/backup.ts';
import { toCSV } from '../domain/csv.ts';

const MAX_BACKUP_BYTES = 25 * 1024 * 1024;

export async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, {
    mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json',
  });
}

async function loadAll() {
  const [sites, templates, inspections, results, deficiencies] = await Promise.all([
    listSites(), listTemplates(), listAllInspections(), listAllResults(), listDeficiencies(),
  ]);
  return { sites, templates, inspections, results, deficiencies };
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. Returns finished inspections exported. */
export async function shareInspectionsCSV(): Promise<number> {
  const a = await loadAll();
  await shareFile(`flarecheck-inspections-${stamp()}.csv`, 'text/csv', toCSV(a.sites, a.inspections, a.results, a.deficiencies), 'Export inspections');
  return a.inspections.filter((i) => i.status === 'finished').length;
}

export async function shareBackup(): Promise<void> {
  const a = await loadAll();
  const backup = makeBackup(a.sites, a.templates, a.inspections, a.results, a.deficiencies, new Date());
  await shareFile(`flarecheck-backup-${stamp()}.json`, 'application/json', JSON.stringify(backup), 'Save FlareCheck backup');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a FlareCheck backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
