import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MOST_LETTERS, readBackup, type BackupRead } from '../logic/backup.ts';
import { dayOf } from '../logic/day.ts';

const PREFIX = 'coreturn-';
const TYPES = {
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
  json: { mimeType: 'application/json', UTI: 'public.json' },
} as const;
/** Tells spreadsheets that the file is UTF-8. */
const MARK = '\uFEFF';

/** Copies made for the share sheet hold the whole board, so none is left lying about longer than needed. */
export function sweep(): void {
  try {
    const ours = Paths.cache
      .list()
      .filter((entry): entry is File => entry instanceof File && entry.name.startsWith(PREFIX));
    ours.forEach((copy) => copy.delete());
  } catch {
    // The phone clears this folder as well.
  }
}

/** Opens the share sheet with a file. False when the phone could not write or share it. */
export async function sendFile(
  name: string,
  type: keyof typeof TYPES,
  text: string,
): Promise<boolean> {
  sweep();
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    const copy = new File(Paths.cache, `${PREFIX}${name}-${dayOf(new Date())}.${type}`);
    copy.create({ overwrite: true });
    copy.write(type === 'csv' ? MARK + text : text);
    await Sharing.shareAsync(copy.uri, TYPES[type]);
    return true;
  } catch {
    return false;
  } finally {
    // Android comes back before the other app has read the file; there the next export or start clears it.
    if (Platform.OS === 'ios') sweep();
  }
}

/** Lets the owner choose a file and reads it. Null when none was chosen. Changes nothing. */
export async function pickBackup(): Promise<BackupRead | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  try {
    // Letters take up to four bytes.
    if ((file.size ?? 0) > MOST_LETTERS * 4) return { ok: false, why: 'too-big' };
    return readBackup(await file.text());
  } finally {
    // iOS hands over a copy made for the app. On Android this is the owner's own file, so it stays.
    if (Platform.OS === 'ios') discard(file);
  }
}

function discard(copy: File): void {
  try {
    copy.delete();
  } catch {
    // It lies in a folder that the phone clears.
  }
}
