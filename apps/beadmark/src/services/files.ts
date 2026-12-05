import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { loadDataset, replaceAll } from '../data/repository';
import { makeBackup, MAX_BACKUP_BYTES, parseBackup, ticketsToCSV, type Backup } from '../domain';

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

const day = (): string => new Date().toISOString().slice(0, 10);

const slug = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';

/** User-initiated only: nothing leaves the device unless the user picks a destination. Returns the ticket count. */
export async function shareTicketsCSV(projectId?: string): Promise<number> {
  const data = await loadDataset();
  const project = projectId ? data.projects.find((p) => p.id === projectId) : undefined;
  const rows = projectId ? data.tickets.filter((t) => t.projectId === projectId) : data.tickets;
  const name = project ? `beadmark-${slug(project.name)}-${day()}.csv` : `beadmark-tickets-${day()}.csv`;
  await shareFile(name, 'text/csv', ticketsToCSV(data, projectId), 'Export inspection tickets');
  return rows.length;
}

export async function shareBackup(): Promise<void> {
  const data = await loadDataset();
  await shareFile(`beadmark-backup-${day()}.json`, 'application/json', JSON.stringify(makeBackup(data, new Date()), null, 2), 'Save BeadMark backup');
}

/** Opens the system picker and validates the whole file. Returns null if the user cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a BeadMark backup.');
  return parseBackup(await file.text());
}

/** Call only after the user has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
