import { File } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import type { Hire } from '../core/hire.ts';
import { filesOf } from '../core/pairs.ts';
import { reportHtml, reportOf } from '../core/report.ts';
import { hireTable } from '../core/sheet.ts';
import { REPORT_EDGE } from '../core/size.ts';
import { dayOf } from '../core/time.ts';
import { drop, pictureFile, shrink } from '../shelf/pictures.ts';
import { look } from '../shelf/store.ts';
import { clearTray, fileName, handOver, newFile } from './tray.ts';

/** A4 in points. */
const PAPER = { width: 595, height: 842 };
const MARGIN = 40;

/** The page cannot open files of the app, so the pictures travel inside it, made smaller first. */
async function inline(path: string): Promise<string | null> {
  try {
    if (!pictureFile(path).exists) return null;
    const { uri, base64 } = await shrink(pictureFile(path).uri, REPORT_EDGE, true);
    drop(uri);
    return base64 === undefined ? null : `data:image/jpeg;base64,${base64}`;
  } catch {
    return null;
  }
}

/** One PDF with every pair of a hire, handed to the share sheet. False when it could not be made or shared. */
export async function sendReport(hire: Hire): Promise<boolean> {
  try {
    const pictures = new Map<string, string>();
    for (const path of filesOf(hire)) {
      const data = await inline(path);
      if (data !== null) pictures.set(path, data);
    }
    const now = Date.now();
    const { uri } = await printToFileAsync({
      html: reportHtml(reportOf(hire, now), pictures),
      ...PAPER,
      margins: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
    });
    const paper = newFile(fileName(`${hire.thing} ${dayOf(hire.outAt)}`, 'pdf'));
    await new File(uri).move(paper);
    return await handOver(paper, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  } catch {
    clearTray();
    return false;
  }
}

async function sendText(
  name: string,
  words: string,
  mimeType: string,
  UTI: string,
): Promise<boolean> {
  try {
    const paper = newFile(name);
    paper.create();
    await paper.write(words);
    return await handOver(paper, { mimeType, UTI });
  } catch {
    clearTray();
    return false;
  }
}
/** Spreadsheets take the first character as a sign for UTF-8. */
export const sendTable = (): Promise<boolean> =>
  sendText(
    `Hireshot hires ${dayOf(Date.now())}.csv`,
    `\uFEFF${hireTable(look().hires)}`,
    'text/csv',
    'public.comma-separated-values-text',
  );
/** Damaged records exactly as they are stored, for whoever helps. */
export const sendUnread = (): Promise<boolean> =>
  sendText(
    `Hireshot unreadable ${dayOf(Date.now())}.json`,
    JSON.stringify(look().unread),
    'application/json',
    'public.json',
  );
