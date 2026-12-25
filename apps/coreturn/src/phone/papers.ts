import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { isAvailableAsync, shareAsync, type SharingOptions } from 'expo-sharing';
import { MOST_LETTERS, readBackup, type BackupRead } from '../logic/backup.ts';
import { dayOf } from '../logic/day.ts';

/** Whatever leaves the app lies in one tray, and the tray is thrown away as a whole. */
const tray = (): Directory => new Directory(Paths.cache, 'coreturn-outgoing');

export function emptyTray(): void {
  try {
    const old = tray();
    if (old.exists) old.delete();
  } catch {
    // It lies in the cache, which the phone empties on its own.
  }
}

async function handOut(name: string, text: string, options: SharingOptions): Promise<boolean> {
  emptyTray();
  try {
    if (!(await isAvailableAsync())) return false;
    const folder = tray();
    folder.create({ idempotent: true });
    const paper = new File(folder, name);
    paper.create();
    paper.write(text);
    await shareAsync(paper.uri, options);
    // On Android the receiving app reads after this point, so the paper stays until the next one or the next start.
    if (Platform.OS === 'ios') emptyTray();
    return true;
  } catch {
    emptyTray();
    return false;
  }
}
const dated = (what: string, ending: string): string =>
  `Coreturn ${what} ${dayOf(new Date())}.${ending}`;

/** Each opens the share sheet. False when the phone could not write or share the file. */
export const sendTable = (csv: string): Promise<boolean> =>
  // Spreadsheets take the first character as a sign for UTF-8.
  handOut(dated('cores', 'csv'), `\uFEFF${csv}`, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
  });
const sendJson =
  (what: string) =>
  (json: string): Promise<boolean> =>
    handOut(dated(what, 'json'), json, { mimeType: 'application/json', UTI: 'public.json' });
export const sendBackup = sendJson('backup');
export const sendDamaged = sendJson('unreadable');

const LETTER_BYTES = 4;
/** The owner picks a file. Null when none was picked; nothing on the board changes here. */
export async function pickBackup(): Promise<BackupRead | null> {
  const { canceled, result } = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (canceled) return null;
  const tooBig = (result.size ?? 0) > MOST_LETTERS * LETTER_BYTES;
  const read: BackupRead = tooBig ? { ok: false, why: 'too-big' } : readBackup(await result.text());
  // On iOS this is a copy made for the app; on Android it is the owner's own file.
  if (Platform.OS === 'ios')
    try {
      result.delete();
    } catch {
      // The phone clears its temporary files.
    }
  return read;
}
