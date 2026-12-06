import { Linking } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { deviceDecimalSeparator, quoteHtml, quoteLabel, quoteSummaryText, type Quote, type Settings } from '../domain/index.ts';

/** Renders the quote to a PDF in the cache and opens the share sheet. Nothing is sent by the app itself. */
export async function shareQuotePdf(quote: Quote, settings: Settings): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html: quoteHtml(quote, settings, deviceDecimalSeparator()) });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Share ${quoteLabel(quote)}`, UTI: 'com.adobe.pdf' });
}

/** Opens the messages app with the summary filled in, addressed to the customer's phone when one is saved. */
export async function textQuoteSummary(quote: Quote, settings: Settings): Promise<void> {
  const number = quote.phone.replace(/[^\d+]/g, '');
  const body = encodeURIComponent(quoteSummaryText(quote, settings));
  const url = `sms:${number}?body=${body}`;
  if (!(await Linking.canOpenURL(url))) throw new Error('This device cannot send text messages.');
  await Linking.openURL(url);
}
