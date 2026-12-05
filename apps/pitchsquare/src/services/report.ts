import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { estimateHtml } from '../domain/reportHtml';
import type { Settings } from '../domain/model';
import type { JobSummary } from '../domain/summary';

/** Builds the client estimate as a PDF and opens the share sheet. Nothing is uploaded by the app. */
export async function shareEstimatePdf(summary: JobSummary, settings: Settings): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html: estimateHtml(summary, settings), base64: false });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share estimate', UTI: 'com.adobe.pdf' });
}
