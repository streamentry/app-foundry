import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MOST_BYTES, readBackup, type BackupRead } from '../domain/backup.ts';
import { dayOf } from '../domain/days.ts';

const OURS = 'skeinlot-';
const KINDS = {
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
  json: { mimeType: 'application/json', UTI: 'public.json' },
} as const;

/** Files made for sharing hold the whole stash. They are removed as soon as nobody can need them any more. */
export function sweepCopies(): void {
  try {
    for (const entry of Paths.cache.list())
      if (entry instanceof File && entry.name.startsWith(OURS)) entry.delete();
  } catch {
    // The phone empties this folder too, only later.
  }
}

/** Writes a copy and opens the share sheet. False when either was not possible. */
export async function handOver(
  name: string,
  kind: keyof typeof KINDS,
  text: string,
): Promise<boolean> {
  sweepCopies();
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    const copy = new File(Paths.cache, `${OURS}${name}-${dayOf(new Date())}.${kind}`);
    copy.create({ overwrite: true });
    // The mark tells spreadsheets that accents are UTF-8.
    copy.write(kind === 'csv' ? `\uFEFF${text}` : text);
    await Sharing.shareAsync(copy.uri, KINDS[kind]);
    return true;
  } catch {
    return false;
  } finally {
    // Android returns before the other app has read the file, so there it goes at the next export or start.
    if (Platform.OS === 'ios') sweepCopies();
  }
}

/** Lets the owner pick a file and reads it. Null when nothing was picked. The stash is not touched here. */
export async function pickBackup(): Promise<BackupRead | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const chosen = picked.result;
  if ((chosen.size ?? 0) > MOST_BYTES) return { ok: false, why: 'too-big' };
  try {
    return readBackup(await chosen.text());
  } finally {
    if (Platform.OS === 'ios') dropPicked(chosen);
  }
}

/** iOS hands over a copy of its own making. On Android this would be the owner's file, so it is left alone there. */
function dropPicked(copy: File): void {
  try {
    copy.delete();
  } catch {
    // It sits in a temporary folder.
  }
}
