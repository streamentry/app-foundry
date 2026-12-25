import { Platform, Share } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { MOST_LETTERS, readBackup, type BackupRead } from '../domain/backup.ts';
import { programmeCsv, reportCsv } from '../domain/csv.ts';
import { dayOf } from '../domain/days.ts';
import { callSheetHtml, callSheetText, programmeHtml, programmeText } from '../domain/papers.ts';
import type { Paper } from '../domain/milestone.ts';
import type { House, Recital } from '../domain/types.ts';

const MARK = 'wingcall-';
const TYPES = {
  pdf: { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' },
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
  json: { mimeType: 'application/json', UTI: 'public.json' },
} as const;
/** A PDF engine that never answers must not keep the buttons locked. */
const PRINT_LIMIT = 30_000;

const quietly = (work: () => void): void => {
  try {
    work();
  } catch {
    // Already gone, or in use. The phone empties this folder as well.
  }
};

/** Copies made for the share sheet hold names. They are removed at the next export, at every start, and on iOS at once. */
export function sweep(): void {
  quietly(() => {
    for (const entry of Paths.cache.list())
      if (entry instanceof File && entry.name.startsWith(MARK)) quietly(() => entry.delete());
  });
  quietly(() => new Directory(Paths.cache, 'Print').delete());
}

async function hand(file: File, kind: keyof typeof TYPES): Promise<void> {
  try {
    await Sharing.shareAsync(file.uri, TYPES[kind]);
  } finally {
    // Android returns before the other app has read the file.
    if (Platform.OS === 'ios') sweep();
  }
}

const target = (name: string, kind: keyof typeof TYPES): File =>
  new File(Paths.cache, `${MARK}${name}-${dayOf(new Date())}.${kind}`);

async function shareText(name: string, kind: 'csv' | 'json', text: string): Promise<void> {
  sweep();
  const file = target(name, kind);
  file.create({ overwrite: true });
  // The mark tells spreadsheets that accents are UTF-8.
  file.write(kind === 'csv' ? `\uFEFF${text}` : text);
  await hand(file, kind);
}

/** US Letter where offices use it, A4 elsewhere, in points. */
const LETTER = new Set(['US', 'CA', 'MX', 'PH', 'CL', 'CO', 'VE', 'CR', 'GT', 'PA', 'DO', 'PR']);
function paperSize(): { width: number; height: number } {
  const region = Intl.DateTimeFormat().resolvedOptions().locale.split('-').at(-1) ?? '';
  return LETTER.has(region) ? { width: 612, height: 792 } : { width: 595, height: 842 };
}

function within<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('The PDF took too long')), PRINT_LIMIT);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

async function sharePdf(name: string, html: string): Promise<void> {
  sweep();
  const margins = { top: 40, bottom: 40, left: 40, right: 40 };
  const { uri } = await within(Print.printToFileAsync({ html, ...paperSize(), margins }));
  const file = target(name, 'pdf');
  if (file.exists) file.delete();
  await new File(uri).move(file);
  await hand(file, 'pdf');
}

/** "16 May 2027" or "May 16, 2027", as the phone writes dates. */
export const dateText = (day: string): string =>
  new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { dateStyle: 'long' });

/** Makes a paper and opens the share sheet. False when that was not possible. Where it went, the phone does not say. */
export async function sharePaper(
  recital: Recital,
  house: House,
  paper: Paper | 'report' | 'call-text',
  h24: boolean,
): Promise<boolean> {
  const style = { h24, dateText: dateText(recital.date) };
  const byText = paper === 'text' || paper === 'call-text';
  try {
    if (!byText && !(await Sharing.isAvailableAsync())) return false;
    if (paper === 'programme') await sharePdf(paper, programmeHtml(recital, style));
    else if (paper === 'call-sheet') await sharePdf(paper, callSheetHtml(recital, house, style));
    else if (paper === 'csv') await shareText('order', 'csv', programmeCsv(recital, house, h24));
    else if (paper === 'report') await shareText('report', 'csv', reportCsv(recital, h24));
    else
      await Share.share({
        message:
          paper === 'text' ? programmeText(recital, style) : callSheetText(recital, house, style),
      });
    return true;
  } catch {
    return false;
  }
}

export async function shareJson(name: 'backup' | 'damaged', text: string): Promise<boolean> {
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    await shareText(name, 'json', text);
    return true;
  } catch {
    return false;
  }
}

/** Lets the teacher choose a file and reads it. Null when none was chosen. Nothing on the phone is changed here. */
export async function pickBackup(): Promise<BackupRead | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  // A letter takes four bytes at most.
  if ((file.size ?? 0) > MOST_LETTERS * 4) return { ok: false, why: 'too-big' };
  return readBackup(await file.text());
}
