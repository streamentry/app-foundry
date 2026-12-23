import { Share } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  linkedReadings, listAllReadings, listItems, listUnits, loadCollections, readingsBetween, replaceAll, ticksBetween,
} from '../data/repository.ts';
import { isRTL, language, region, t } from '../i18n';
import { clock, dayFull } from '../ui/format.ts';
import { UserError } from '../domain/messages.ts';
import { makeBackup, parseBackup, type Backup } from '../domain/backup.ts';
import { readingsToCSV } from '../domain/csv.ts';
import { dayEndMs, dayStartMs, type DateKey } from '../domain/dates.ts';
import { buildTextSummary } from '../domain/log.ts';
import { buildReportHtml } from '../domain/report.ts';
import type { TempScale } from '../domain/temperature.ts';
import { reportLimitMs, within } from '../domain/timeLimit.ts';

const MAX_BACKUP_BYTES = 100 * 1024 * 1024;
const EXPORT_PREFIX = 'coldhold-';

async function assertCanShare(): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new UserError('err.shareUnavailable');
}

/** Runs a clean-up. The system empties the cache as well; a file it is holding must not stop an export or a delete. */
function tidy(remove: () => void): void {
  try {
    remove();
  } catch {
    // Already gone, or in use.
  }
}

/** Deletes the copies earlier exports left in the cache. The share sheet has handed its own copy on by then. */
export function clearExports(): void {
  tidy(() => {
    for (const entry of Paths.cache.list()) if (entry instanceof File && entry.name.startsWith(EXPORT_PREFIX)) tidy(() => entry.delete());
  });
  // Where expo-print makes a PDF. One stays there when the app is closed or gives up before it is shared.
  tidy(() => new Directory(Paths.cache, 'Print').delete());
}

async function shareFile(name: string, mimeType: string, content: string, title: string): Promise<void> {
  await assertCanShare();
  clearExports();
  const file = new File(Paths.cache, `${EXPORT_PREFIX}${name}`);
  file.create({ overwrite: true });
  await file.write(content);
  await Sharing.shareAsync(file.uri, {
    mimeType,
    dialogTitle: title,
    UTI: mimeType === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json',
  });
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

/** User-initiated only: nothing leaves the device unless the owner picks a destination. Returns the reading count. */
export async function shareReadingsCSV(range: { from: DateKey; to: DateKey } | null): Promise<number> {
  const [units, readings, linked] = await Promise.all([
    listUnits(),
    range ? readingsBetween(dayStartMs(range.from), dayEndMs(range.to)) : listAllReadings(),
    range ? linkedReadings(dayStartMs(range.from), dayEndMs(range.to)) : [],
  ]);
  const label = range ? `${range.from}-to-${range.to}` : `all-${stamp()}`;
  await shareFile(`readings-${label}.csv`, 'text/csv', readingsToCSV(units, readings, linked), t('report.csv'));
  return readings.length;
}

/** US Letter where it is the everyday paper size, A4 elsewhere, in points. */
const LETTER_REGIONS = new Set(['US', 'CA', 'MX', 'PH', 'CL', 'CO', 'VE', 'CR', 'GT', 'PA', 'DO', 'PR']);
const PAPER = region !== null && LETTER_REGIONS.has(region) ? { width: 612, height: 792 } : { width: 595, height: 842 };

/** iOS takes the margins from here; Android reads the `@page` rule in the report. */
const MARGINS = { top: 40, bottom: 40, left: 40, right: 40 };

/** Everything a report needs for a date range, rechecks logged after it included. */
async function loadRange(from: DateKey, to: DateKey) {
  const [start, end] = [dayStartMs(from), dayEndMs(to)];
  const [units, items, readings, linked, ticks] = await Promise.all([
    listUnits(), listItems(), readingsBetween(start, end), linkedReadings(start, end), ticksBetween(from, to),
  ]);
  return { units, items, readings, linked, ticks };
}

/** Makes the printable log as a PDF and opens the share sheet, which also offers Print. */
export async function shareReport(options: { from: DateKey; to: DateKey; scale: TempScale; kitchen: string }): Promise<void> {
  await assertCanShare();
  const { from, to } = options;
  clearExports();
  const { units, items, readings, linked, ticks } = await loadRange(from, to);
  const html = buildReportHtml({ ...options, units, items, readings, linked, ticks, t, language, rtl: isRTL, formatDate: dayFull, formatTime: clock });
  // Android's PDF engine can hang without a result or an error, and the buttons would stay off for good.
  const printing = Print.printToFileAsync({ html, ...PAPER, margins: MARGINS });
  const { uri } = await within(reportLimitMs(readings.length), printing, (late) => new File(late.uri).delete());
  const printed = new File(uri);
  const target = new File(Paths.cache, `${EXPORT_PREFIX}${from}-to-${to}.pdf`);
  if (target.exists) target.delete();
  await printed.move(target);
  await Sharing.shareAsync(target.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t('report.title') });
}

/** Opens the share sheet with a plain-text summary for the date range. Returns the reading count in range. */
export async function shareTextSummary(from: DateKey, to: DateKey, scale: TempScale): Promise<number> {
  const range = await loadRange(from, to);
  const message = buildTextSummary({ from, to, ...range, scale, t });
  await Share.share({ message, title: t('summary.title', { from, to }) });
  return range.readings.length;
}

export async function shareBackup(): Promise<void> {
  const data = await loadCollections();
  await shareFile(`backup-${stamp()}.json`, 'application/json', JSON.stringify(makeBackup(data, new Date())), t('settings.backup'));
}

/** Opens the system picker and validates the whole file. Returns null if the owner cancels. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) throw new UserError('err.backup.damaged');
  return parseBackup(await file.text());
}

/** Call only after the owner has confirmed that current records will be replaced. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await replaceAll(backup);
}
