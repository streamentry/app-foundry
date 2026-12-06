import * as Print from 'expo-print';
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dateKey, entriesInRange, reportHtml, type DateKey, type Entry, type Settings } from '../domain/index.ts';
import { removeQuietly } from './files';

/** Renders the report to a PDF in the cache, opens the share sheet and deletes the copy afterwards. Nothing is sent anywhere by the app itself. */
export async function shareReportPdf(entries: readonly Entry[], settings: Settings, from: DateKey, to: DateKey): Promise<number> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const html = reportHtml({ entries, settings, from, to, generatedOn: dateKey(new Date()) });
  const { uri } = await Print.printToFileAsync({ html });
  try {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share ParentLog report', UTI: 'com.adobe.pdf' });
  } finally {
    removeQuietly(new File(uri));
  }
  return entriesInRange(entries, from, to).length;
}
