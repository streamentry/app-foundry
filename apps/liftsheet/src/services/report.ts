import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { estimateHtml, formatNumber, inspectionReportHtml, type EstimateLine, type Inspection, type Item, type Settings } from '../domain/index.ts';

/** Renders HTML to a PDF in the cache and opens the share sheet. Nothing is sent anywhere by the app itself. */
async function sharePdf(html: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title, UTI: 'com.adobe.pdf' });
}

export function shareReportPdf(inspection: Inspection, items: readonly Item[], settings: Settings): Promise<void> {
  return sharePdf(inspectionReportHtml(inspection, items, settings), `Share ${formatNumber(inspection.number)} report`);
}

export function shareEstimatePdf(inspection: Inspection, items: readonly Item[], lines: readonly EstimateLine[], settings: Settings): Promise<void> {
  return sharePdf(estimateHtml(inspection, items, lines, settings), `Share ${formatNumber(inspection.number)} estimate`);
}
