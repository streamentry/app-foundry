import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { MOST_BYTES, readBundle, writeBundle, type BundleRead } from '../model/bundle.ts';
import { isDone } from '../model/checks.ts';
import { jobCsv } from '../model/csv.ts';
import { dayOf } from '../model/days.ts';
import { jobPaper } from '../model/paper.ts';
import type { Job } from '../model/types.ts';
import { review } from '../keep/review.ts';
import { saveJob, saveMemory, store, unreadText } from '../keep/roofs.ts';

const TYPES = {
  pdf: { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' },
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
  json: { mimeType: 'application/json', UTI: 'public.json' },
} as const;
/** For iOS, which does not read them from the page. */
const MARGINS = { top: 40, right: 34, bottom: 40, left: 34 } as const;
type Kind = keyof typeof TYPES;

/** Everything made for sharing lies in one folder, so that nothing is overlooked when it is emptied. */
const outbox = (): Directory => new Directory(Paths.cache, 'handover');
export function sweep(): void {
  try {
    const box = outbox();
    if (box.exists) box.delete();
  } catch {
    // The phone empties its cache by itself, only later.
  }
}

/** Fills a file and opens the share sheet on it. False when that was not possible. */
async function send(
  name: string,
  kind: Kind,
  fill: (file: File) => Promise<void>,
): Promise<boolean> {
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    sweep();
    const box = outbox();
    box.create({ intermediates: true, idempotent: true });
    const file = new File(box, `${name}.${kind}`);
    await fill(file);
    await Sharing.shareAsync(file.uri, { ...TYPES[kind], dialogTitle: `${name}.${kind}` });
    return true;
  } catch {
    return false;
  } finally {
    // Android comes back while the other app is still reading. There the folder is emptied before the next file and at launch.
    if (Platform.OS === 'ios') sweep();
  }
}
const written =
  (text: string) =>
  async (file: File): Promise<void> => {
    file.create({ overwrite: true });
    file.write(text);
  };

function fileName(job: Job): string {
  const plain = job.name
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return plain === '' ? 'roof-map' : `${plain}-roof-map`;
}

/** A copy went out. For a finished map that is the task the app is there for, once until the map changes again. */
function handedOver(job: Job): void {
  const first = job.sentAt === null || job.sentAt < job.changedAt;
  const latest = store().jobs.find((j) => j.id === job.id);
  if (latest === undefined || latest.changedAt !== job.changedAt) return;
  if (saveJob({ ...latest, sentAt: Date.now() }) && first && !job.sample && isDone(job))
    review.completed();
}

export async function givePdf(job: Job): Promise<boolean> {
  const html = jobPaper(job, { company: store().prefs.company, today: dayOf(new Date()) });
  const given = await send(fileName(job), 'pdf', async (file) => {
    const { uri } = await Print.printToFileAsync({ html, margins: MARGINS });
    await new File(uri).move(file);
  });
  if (given) handedOver(job);
  return given;
}
export async function giveCsv(job: Job): Promise<boolean> {
  // The mark in front tells spreadsheets that accents are UTF-8.
  const given = await send(fileName(job), 'csv', written(`\uFEFF${jobCsv(job)}`));
  if (given) handedOver(job);
  return given;
}

export async function giveBackup(): Promise<'given' | 'failed' | 'too-big'> {
  const now = Date.now();
  const jobs = store().jobs.filter((j) => !j.sample);
  const file = writeBundle(jobs, store().prefs, now);
  if (!file.ok) return 'too-big';
  if (!(await send(`arraytag-backup-${dayOf(new Date(now))}`, 'json', written(file.text))))
    return 'failed';
  saveMemory({ ...store().memory, copiedAt: now });
  return 'given';
}
export async function giveUnread(): Promise<boolean> {
  const text = unreadText();
  return text !== null && send('arraytag-unread-jobs', 'json', written(text));
}

/** Lets somebody choose a backup and reads it. Null when nothing was chosen. No job is touched here. */
export async function pickBundle(): Promise<BundleRead | null> {
  const choice = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (choice.canceled) return null;
  const file = choice.result;
  if ((file.size ?? 0) > MOST_BYTES) return { ok: false, why: 'too-big' };
  const read = readBundle(await file.text());
  // On iOS this is a copy made for the app. On Android it is the owner's own file.
  if (Platform.OS === 'ios') {
    try {
      file.delete();
    } catch {
      // It lies in a temporary folder.
    }
  }
  return read;
}
