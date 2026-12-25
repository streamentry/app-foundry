import { Platform, Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { MOST_BYTES, readBackup, writeBackup, type BackupRead } from '../core/backup.ts';
import { piecesCsv } from '../core/csv.ts';
import { dayOf } from '../core/days.ts';
import type { Job } from '../core/job.ts';
import { sheetHtml, sheetText } from '../core/sheet.ts';
import { now, write } from './store.ts';

/** What leaves the phone, always through the share sheet and always because the owner asked for it. */
const PREFIX = 'boltrun-';
const TYPES = {
  pdf: { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' },
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
  json: { mimeType: 'application/json', UTI: 'public.json' },
} as const;
type Type = keyof typeof TYPES;

const quietly = (work: () => void): void => {
  try {
    work();
  } catch {
    // Everything here lies in the cache, which the phone empties by itself.
  }
};
/** Removes the copies made for sharing. */
export const sweep = (): void =>
  quietly(() => {
    for (const entry of Paths.cache.list())
      if (entry instanceof File && entry.name.startsWith(PREFIX)) entry.delete();
  });

/** What a file name may hold of the name of a job. */
function slug(name: string): string {
  const letters = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  const short = letters.slice(0, 40).replace(/^-+|-+$/g, '');
  return short === '' ? '' : `${short}-`;
}

async function hand(
  title: string,
  type: Type,
  fill: (to: File) => Promise<void> | void,
): Promise<boolean> {
  sweep();
  let shown = false;
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    const copy = new File(Paths.cache, `${PREFIX}${title}-${dayOf(Date.now())}.${type}`);
    await fill(copy);
    await Sharing.shareAsync(copy.uri, TYPES[type]);
    shown = true;
  } catch {
    shown = false;
  }
  // On Android the other app may still be reading; there the copy goes at the next start or the next share.
  if (!shown || Platform.OS === 'ios') sweep();
  return shown;
}
const text =
  (content: string) =>
  (to: File): void => {
    to.create({ overwrite: true });
    to.write(content);
  };

export async function shareText(job: Job): Promise<boolean> {
  const message = sheetText(job);
  if (message === null) return false;
  return Share.share({ message }).then(
    (r) => r.action !== 'dismissedAction',
    () => false,
  );
}
/** The mark in front tells spreadsheets that the text is UTF-8. */
export const shareCsv = (job: Job): Promise<boolean> =>
  hand(`${slug(job.name)}pieces`, 'csv', text(`\uFEFF${piecesCsv(job)}`));

export async function sharePdf(job: Job): Promise<boolean> {
  const html = sheetHtml(job);
  if (html === null) return false;
  return hand(`${slug(job.name)}cut-sheet`, 'pdf', async (to) => {
    const { uri } = await Print.printToFileAsync({ html });
    const printed = new File(uri);
    try {
      await printed.move(to);
    } catch (e) {
      quietly(() => printed.delete());
      throw e;
    }
  });
}

export async function shareBackup(): Promise<boolean> {
  const { jobs, fabrics, settings } = now();
  const at = new Date();
  const done = await hand('backup', 'json', text(writeBackup({ jobs, fabrics }, settings, at)));
  if (done) write({ backedUpOn: dayOf(at.getTime()) });
  return done;
}
/** The rows that could not be read, letter for letter. */
export const shareUnread = (): Promise<boolean> =>
  hand('damaged', 'json', text(JSON.stringify({ app: 'boltrun', damaged: now().unread })));

/** Null when nothing was picked. Reads and changes nothing. */
export async function pickBackup(): Promise<BackupRead | null> {
  const { canceled, result } = await File.pickFileAsync({
    mimeTypes: ['application/json', 'text/plain', '*/*'],
  });
  if (canceled) return null;
  if ((result.size ?? 0) > MOST_BYTES) return { ok: false, why: 'too-big' };
  const read = readBackup(await result.text());
  // iOS hands over a copy made for us. On Android it is the owner's own file.
  if (Platform.OS === 'ios') quietly(() => result.delete());
  return read;
}
