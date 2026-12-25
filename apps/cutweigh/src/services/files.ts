import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MOST_BYTES, readBackup, type BackupRead } from '../domain/backup.ts';
import { dayOf } from '../domain/days.ts';
import { damagedText } from '../state/ledger.ts';

const PREFIX = 'cutweigh-';
const TYPES = {
  json: { mimeType: 'application/json', UTI: 'public.json' },
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
} as const;

/** Removes the copies made for sharing. They hold the owner's prices, so none stays longer than it is needed. */
export function sweep(): void {
  try {
    for (const found of Paths.cache.list())
      if (found instanceof File && found.name.startsWith(PREFIX)) found.delete();
  } catch {
    // A cache folder; the system clears it as well.
  }
}

/** Makes a file and opens the share sheet for it. False when that was not possible. */
export async function handOver(what: string, type: 'json' | 'csv', text: string): Promise<boolean> {
  sweep();
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    const file = new File(Paths.cache, `${PREFIX}${what}-${dayOf(new Date())}.${type}`);
    file.create({ overwrite: true });
    // Without the mark, spreadsheets take the pound sign for two other letters.
    file.write(type === 'csv' ? `\uFEFF${text}` : text);
    await Sharing.shareAsync(file.uri, TYPES[type]);
    return true;
  } catch {
    return false;
  } finally {
    // On Android the call ends while the other app may still be reading. The next share or start removes that file.
    if (Platform.OS === 'ios') sweep();
  }
}

export async function sendDamaged(): Promise<boolean> {
  const text = damagedText();
  return text !== null && handOver('damaged', 'json', text);
}

/** Lets the owner choose a file and reads it. Null when nothing was chosen. The book is not touched here. */
export async function pickBackup(): Promise<BackupRead | null> {
  const { canceled, result } = await File.pickFileAsync({
    mimeTypes: ['application/json', 'text/plain', '*/*'],
  });
  if (canceled) return null;
  if ((result.size ?? 0) > MOST_BYTES) return { ok: false, why: 'too-big' };
  return readBackup(await result.text());
}
