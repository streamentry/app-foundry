import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { billHtml, type Bill } from '../domain/index.ts';

/** Renders the bill summary to a PDF in the cache and opens the share sheet. Nothing is sent anywhere by the app itself. */
export async function shareBillPdf(bill: Bill, recipientName: string, currency: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html: billHtml(bill, recipientName, currency) });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Share ${bill.provider} summary`, UTI: 'com.adobe.pdf' });
}
