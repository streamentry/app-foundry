import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { BACKUP_MAX_BYTES, parseBackup, type BackupResult } from '../domain/backup.ts';
import { entriesCsv } from '../domain/csv.ts';
import { dayOf } from '../domain/days.ts';
import type { Book } from '../domain/types.ts';

const PREFIX = 'crateback-';
/** Tells spreadsheets that the file is UTF-8, so that names keep their accents. */
const UTF8_MARK = '\uFEFF';

/** Removes the copies made for sharing. They hold customer names and should not stay behind. */
export function clearCopies(): void {
  try {
    for (const f of Paths.cache.list())
      if (f instanceof File && f.name.startsWith(PREFIX)) f.delete();
  } catch {
    // The system empties the cache in its own time.
  }
}

async function share(name: string, content: string, mimeType: string, UTI: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('This phone cannot share files.');
  clearCopies();
  const file = new File(Paths.cache, `${PREFIX}${name}`);
  file.create({ overwrite: true });
  file.write(content);
  try {
    await Sharing.shareAsync(file.uri, { mimeType, UTI, dialogTitle: file.name });
  } finally {
    // On iOS the sheet returns when it is done with the file. On Android the chosen app may still be reading it, so
    // the copy goes at the next export, restore or start.
    if (Platform.OS === 'ios') clearCopies();
  }
}

const stamp = (): string => dayOf(new Date());

export const shareCsv = (book: Book): Promise<void> =>
  share(
    `stops-${stamp()}.csv`,
    UTF8_MARK + entriesCsv(book),
    'text/csv',
    'public.comma-separated-values-text',
  );

const shareJson = (name: string, text: string): Promise<void> =>
  share(`${name}-${stamp()}.json`, text, 'application/json', 'public.json');

export const shareBackup = (text: string): Promise<void> => shareJson('backup', text);
export const shareUnreadable = (text: string): Promise<void> => shareJson('unreadable', text);

/** Reads and checks a picked file. Null when the owner backs out. Nothing is changed here. */
export async function pickBackup(): Promise<BackupResult | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  try {
    if ((file.size ?? 0) > BACKUP_MAX_BYTES) return { ok: false, reason: 'too_large' };
    return parseBackup(await file.text());
  } finally {
    // iOS hands over a copy, which should not stay behind. On Android it is the owner's own file.
    if (Platform.OS === 'ios') {
      try {
        file.delete();
      } catch {
        // The system empties that folder in its own time.
      }
    }
  }
}
