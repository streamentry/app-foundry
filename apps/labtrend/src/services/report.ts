import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { summaryHtml, type SummaryInput } from '../domain/index.ts';

/** Renders the one-page summary to a PDF in the cache and opens the share sheet. Nothing is sent by the app itself. */
export async function shareSummaryPdf(input: SummaryInput): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html: summaryHtml(input) });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share summary', UTI: 'com.adobe.pdf' });
}
