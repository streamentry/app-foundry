import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  listBuildings, listFindings, listTasks, listTemplates, listUnits, listVisits, replaceAll,
} from '../data/repository';
import {
  dateKey, findingsToCSV, makeBackup, parseBackup, tasksToCSV, visitsToCSV, type Backup, type Records,
} from '../domain';
import { t } from '../i18n';

const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
}

async function loadAll(): Promise<Records> {
  const [templates, buildings, units, tasks, visits, findings] = await Promise.all([
    listTemplates(), listBuildings(), listUnits(), listTasks(), listVisits(), listFindings(),
  ]);
  return { templates, buildings, units, tasks, visits, findings };
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the mechanic picks a destination. */
export async function shareVisitLog(): Promise<number> {
  const r = await loadAll();
  await shareFile(`hoistlog-visits-${stamp()}.csv`, 'text/csv', visitsToCSV(r.buildings, r.units, r.visits, r.findings), t.sharing.exportVisits);
  return r.visits.length;
}

export async function shareTaskStatus(): Promise<number> {
  const r = await loadAll();
  await shareFile(`hoistlog-tasks-${stamp()}.csv`, 'text/csv', tasksToCSV(r.buildings, r.units, r.tasks, dateKey(new Date())), t.sharing.exportTasks);
  return r.tasks.length;
}

export async function shareFindings(): Promise<number> {
  const r = await loadAll();
  await shareFile(`hoistlog-findings-${stamp()}.csv`, 'text/csv', findingsToCSV(r.buildings, r.units, r.findings), t.sharing.exportFindings);
  return r.findings.length;
}

export async function shareBackup(): Promise<void> {
  const json = JSON.stringify(makeBackup(await loadAll(), new Date()), null, 2);
  await shareFile(`hoistlog-backup-${stamp()}.json`, 'application/json', json, t.sharing.saveBackup);
}

/** Opens the system picker and validates the whole file. Returns null if the user cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a HoistLog backup.');
  return parseBackup(await file.text());
}

/** Call only after the user has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
