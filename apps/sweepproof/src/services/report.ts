import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { reportHtml, textSummary, type SiteSummary } from '../domain/index.ts';
import { formatDate, formatMinutes, formatTime } from '../ui/format';

const FORMAT = { date: (k: string) => formatDate(k), time: formatTime, duration: formatMinutes };

/** Renders the report to a PDF in the cache and opens the share sheet. Nothing is sent by the app itself. */
export async function shareReportPdf(summary: SiteSummary, business: string, contact: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html: reportHtml(summary, business, contact, FORMAT) });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Share ${summary.site.name} report`, UTI: 'com.adobe.pdf' });
}

export const reportText = (summary: SiteSummary, business: string): string => textSummary(summary, business, FORMAT);
