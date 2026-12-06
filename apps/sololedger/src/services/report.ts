import { File } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { quarterHtml, type Category, type Entry, type Settings } from '../domain/index.ts';

/** Renders the quarter summary to a PDF in the cache and opens the share sheet. Nothing is sent anywhere by the app itself. */
export async function shareQuarterPdf(args: {
  readonly entries: readonly Entry[]; readonly categories: readonly Category[]; readonly settings: Settings; readonly start: string; readonly label: string;
}): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html: quarterHtml(args) });
  try {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Share ${args.label}`, UTI: 'com.adobe.pdf' });
  } finally {
    try { const pdf = new File(uri); if (pdf.exists) pdf.delete(); } catch { /* the cache is cleared by the system anyway */ }
  }
}
