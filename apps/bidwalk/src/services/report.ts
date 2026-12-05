import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { bidHtml, formatBidNumber, selectionsHtml, type Bid, type Settings } from '../domain/index.ts';

/** Renders HTML to a PDF in the cache and opens the share sheet. Nothing is sent anywhere by the app itself. */
async function sharePdf(html: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title, UTI: 'com.adobe.pdf' });
}

export const shareBidPdf = (bid: Bid, settings: Settings): Promise<void> => sharePdf(bidHtml(bid, settings), `Share ${formatBidNumber(bid.number)}`);

export const shareSelectionsPdf = (bid: Bid, settings: Settings): Promise<void> => (
  sharePdf(selectionsHtml(bid, settings), `Share ${formatBidNumber(bid.number)} selections`)
);
