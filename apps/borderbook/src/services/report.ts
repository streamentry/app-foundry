import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { loadAll } from '../data/repository';
import { dateKey, yearReportHtml } from '../domain/index.ts';
import { placeName } from '../ui/format';

/** Renders the year summary to a PDF in the cache and opens the share sheet. Nothing is sent by the app itself. */
export async function shareYearPdf(year: number): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const html = yearReportHtml(await loadAll(), year, dateKey(new Date()), placeName);
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Share ${year} summary`, UTI: 'com.adobe.pdf' });
}
