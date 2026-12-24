import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MAX_BACKUP_BYTES, backupText, parseBackup } from '../domain/backup.ts';
import { dispatchesCSV, picksCSV } from '../domain/csv.ts';
import { dayOf } from '../domain/dates.ts';
import type { Farm, WeightUnit } from '../domain/types.ts';

const EXPORT = 'furrowlot-';
const stamp = (): string => dayOf(Date.now());

/** Removes the copies made for sharing, so deleted records do not live on in the app's cache. */
export function clearExports(): void {
  for (const f of Paths.cache.list())
    if (f instanceof File && f.name.startsWith(EXPORT)) f.delete();
}

/** Opens the system share sheet. Nothing leaves the device unless the owner picks a destination. */
async function shareFile(
  name: string,
  mimeType: string,
  content: string,
  UTI: string,
): Promise<void> {
  if (!(await Sharing.isAvailableAsync()))
    throw new Error('File sharing is not available on this device.');
  clearExports();
  const file = new File(Paths.cache, `${EXPORT}${name}`);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: file.name, UTI });
}

const CSV = 'public.comma-separated-values-text';
export const sharePicks = (farm: Farm, unit: WeightUnit): Promise<void> =>
  shareFile(`harvest-${stamp()}.csv`, 'text/csv', picksCSV(farm, unit), CSV);
export const shareDispatches = (farm: Farm, unit: WeightUnit): Promise<void> =>
  shareFile(`sent-${stamp()}.csv`, 'text/csv', dispatchesCSV(farm, unit), CSV);
export const shareBackup = (farm: Farm): Promise<void> =>
  shareFile(
    `backup-${stamp()}.json`,
    'application/json',
    backupText(farm, new Date()),
    'public.json',
  );

/** iOS hands over a copy of the picked file, removed once read. On Android it is the owner's own file and is left alone. */
async function readPicked(file: File): Promise<string> {
  try {
    if ((file.size ?? 0) > MAX_BACKUP_BYTES)
      throw new RangeError('That file is too large to be a Furrowlot backup.');
    return await file.text();
  } finally {
    try {
      if (Platform.OS === 'ios' && file.exists) file.delete();
    } catch {
      // iOS empties that folder itself in time; a good backup is not refused because of it.
    }
  }
}

/** Validates the whole file before returning; null if the owner cancels. */
export async function pickBackup(): Promise<Farm | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  // What is being replaced must not live on as an exported copy.
  clearExports();
  return parseBackup(await readPicked(picked.result));
}
