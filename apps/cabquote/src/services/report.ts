import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { invoiceHtml, quoteHtml, type Customer, type Invoice, type Payment, type Quote, type Settings } from '../domain/index.ts';

/** Renders HTML to a PDF in the cache and opens the share sheet. Nothing is sent anywhere by the app itself. */
async function sharePdf(html: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title, UTI: 'com.adobe.pdf' });
}

export function shareQuotePdf(quote: Quote, customer: Customer, settings: Settings, label: string): Promise<void> {
  return sharePdf(quoteHtml(quote, customer, settings), `Share ${label}`);
}

export function shareInvoicePdf(invoice: Invoice, payments: readonly Payment[]): Promise<void> {
  return sharePdf(invoiceHtml(invoice, payments), `Share ${invoice.label}`);
}
