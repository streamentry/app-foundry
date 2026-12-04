import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { listCertifications, listCycles, listEntries, replaceAll } from '../data/repository';
import { makeBackup, parseBackup, toCSV, type Backup } from '../domain/certs';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
}

async function loadAll() {
  const [certs, cycles, entries] = await Promise.all([listCertifications(), listCycles(), listEntries()]);
  return { certs, cycles, entries };
}

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareEvidenceCSV(): Promise<number> {
  const { certs, cycles, entries } = await loadAll();
  const stamp = new Date().toISOString().slice(0, 10);
  await shareFile(`certoak-evidence-ledger-${stamp}.csv`, 'text/csv', toCSV(certs, cycles, entries), 'Export evidence ledger');
  return entries.length;
}

export async function shareBackup(): Promise<void> {
  const { certs, cycles, entries } = await loadAll();
  const stamp = new Date().toISOString().slice(0, 10);
  await shareFile(`certoak-backup-${stamp}.json`, 'application/json', JSON.stringify(makeBackup(certs, cycles, entries, new Date()), null, 2), 'Save CertOak backup');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a CertOak backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
