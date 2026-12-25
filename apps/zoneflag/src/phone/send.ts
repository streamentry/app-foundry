import { Platform } from 'react-native';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  MOST_BYTES,
  openBackup,
  packBackup,
  picturesOf,
  withPictures,
  type OpenResult,
} from '../keep/backup.ts';
import { now } from '../keep/store.ts';
import { chartPage, PAPER, viewPage, viewPaper } from '../yard/print.ts';
import { flagTable, repairTable } from '../yard/table.ts';
import { dayOf } from '../yard/day.ts';
import type { View } from '../yard/types.ts';
import { bytesOf, dataAddress } from './pictures.ts';

/** Files on their way out lie here. The folder is emptied before the next one and at each start. */
const tray = (): Directory => new Directory(Paths.cache, 'outgoing');
export function clearTray(): void {
  try {
    if (tray().exists) tray().delete();
  } catch {
    // In the cache, which the phone empties by itself.
  }
}

type Kind = { readonly mimeType: string; readonly UTI: string };
const PDF: Kind = { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' };
const CSV: Kind = { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' };
const JSON_FILE: Kind = { mimeType: 'application/json', UTI: 'public.json' };
const ZIP: Kind = { mimeType: 'application/zip', UTI: 'public.zip-archive' };

/** A file name that every system takes, with the day in it. */
export const nameOf = (words: string, ending: string): string => {
  const tidy = words
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
  return `zoneflag-${[...tidy].slice(0, 40).join('')}-${dayOf(Date.now())}.${ending}`;
};

let busy = false;
/** Makes one file and opens the share sheet. False when either did not work; a second call meanwhile does nothing. */
async function send(
  name: string,
  kind: Kind,
  make: (file: File) => Promise<void>,
): Promise<boolean> {
  if (busy) return true;
  busy = true;
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    clearTray();
    tray().create({ intermediates: true, idempotent: true });
    const file = new File(tray(), name);
    await make(file);
    await Sharing.shareAsync(file.uri, kind);
    // On Android the other app may read on after the sheet has closed. There the tray waits for the next start.
    if (Platform.OS === 'ios') clearTray();
    return true;
  } catch {
    return false;
  } finally {
    busy = false;
  }
}
const text = (words: string) => async (file: File) => {
  file.create();
  await file.write(words);
};
const pdf =
  (html: string, { w, h, margin }: { w: number; h: number; margin: number }) =>
  async (file: File) => {
    const margins = { top: margin, right: margin, bottom: margin, left: margin };
    const { uri } = await printToFileAsync({ html, width: w, height: h, margins });
    await new File(uri).move(file);
  };

export function sendChart(): Promise<boolean> {
  const { yard, settings } = now();
  const html = chartPage(yard, settings.system, dayOf(Date.now()));
  return send(nameOf('door chart', 'pdf'), PDF, pdf(html, PAPER[settings.system]));
}
export async function sendView(view: View): Promise<boolean> {
  const { yard, settings } = now();
  return send(nameOf(view.name, 'pdf'), PDF, async (file) => {
    const photo = view.picture && (await dataAddress(view.picture));
    const html = viewPage(yard, view, photo, settings.system, dayOf(Date.now()));
    await pdf(html, viewPaper(view, settings.system))(file);
  });
}

/** Tells spreadsheets that the file is UTF-8. */
const MARK = '\uFEFF';
export const sendFlags = (): Promise<boolean> =>
  send(nameOf('flags', 'csv'), CSV, text(MARK + flagTable(now().yard, now().settings.system)));
export const sendRepairs = (): Promise<boolean> =>
  send(nameOf('repairs', 'csv'), CSV, text(MARK + repairTable(now().yard)));
export const sendRaw = (raw: string): Promise<boolean> =>
  send(nameOf('unreadable', 'json'), JSON_FILE, text(raw));

/** How many pictures of the yard are no longer on the phone and will be missing in a backup. */
export type BackupSent = { readonly sent: boolean; readonly missing: number };
export async function sendBackup(): Promise<BackupSent> {
  const { yard, settings } = now();
  let missing = 0;
  const sent = await send(nameOf('backup', 'zip'), ZIP, async (file) => {
    const files = picturesOf(yard);
    const pictures = await bytesOf(files);
    missing = files.length - pictures.size;
    const whole = missing === 0 ? yard : withPictures(yard, (f) => (pictures.has(f) ? f : null));
    const pieces = packBackup(whole, settings, pictures, Date.now());
    if (pieces.reduce((n, p) => n + p.length, 0) > MOST_BYTES) throw new Error('Too large.');
    file.create();
    const handle = file.open(FileMode.WriteOnly);
    try {
      for (const piece of pieces) if (piece.length > 0) handle.writeBytes(piece);
    } finally {
      handle.close();
    }
  });
  return { sent, missing };
}

/** Lets the owner pick a file and checks it. Null when they back out. Changes nothing. */
export async function pickBackup(): Promise<OpenResult | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/zip', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  try {
    if (file.size > MOST_BYTES) return { ok: false, why: 'too_large' };
    return openBackup(await file.bytes());
  } catch {
    return { ok: false, why: 'damaged' };
  } finally {
    // On iOS this is a copy in our own folder. On Android it is the owner's file, which stays.
    if (Platform.OS === 'ios') {
      try {
        file.delete();
      } catch {
        // Cleared by the phone later.
      }
    }
  }
}
