import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { listCalculations, listSheets, replaceAll } from '../data/repository';
import { makeBackup, parseBackup, sheetToText, toCSV, type Backup, type Sheet } from '../domain/index.ts';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

const UTI: Readonly<Record<string, string>> = {
  'text/csv': 'public.comma-separated-values-text',
  'text/plain': 'public.plain-text',
  'application/json': 'public.json',
};

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI: UTI[mimeType] ?? 'public.data' });
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

const slug = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'sheet';

/** User-initiated only: nothing leaves the device unless the owner picks a destination. */
export async function shareAllCSV(): Promise<number> {
  const [sheets, calcs] = await Promise.all([listSheets(), listCalculations()]);
  await shareFile(`ampbench-calculations-${stamp()}.csv`, 'text/csv', toCSV(sheets, calcs), 'Export calculations');
  return calcs.length;
}

export async function shareSheetCSV(sheet: Sheet): Promise<void> {
  const calcs = (await listCalculations()).filter((c) => c.sheetId === sheet.id);
  await shareFile(`ampbench-${slug(sheet.name)}-${stamp()}.csv`, 'text/csv', toCSV([sheet], calcs), `Share ${sheet.name}`);
}

export async function shareSheetText(sheet: Sheet): Promise<void> {
  const calcs = (await listCalculations()).filter((c) => c.sheetId === sheet.id);
  await shareFile(`ampbench-${slug(sheet.name)}-${stamp()}.txt`, 'text/plain', sheetToText(sheet, calcs, new Date()), `Share ${sheet.name}`);
}

export async function shareBackup(): Promise<void> {
  const [sheets, calcs] = await Promise.all([listSheets(), listCalculations()]);
  const json = JSON.stringify(makeBackup(sheets, calcs, new Date()), null, 2);
  await shareFile(`ampbench-backup-${stamp()}.json`, 'application/json', json, 'Save AmpBench backup');
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be an AmpBench backup.');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
