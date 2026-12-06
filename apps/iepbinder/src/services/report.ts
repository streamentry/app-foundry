import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File } from 'expo-file-system';
import { claimsHtml, meetingHtml, type Child, type Claim, type Meeting } from '../domain/index.ts';

const deviceLocale = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
};

/** Renders HTML to a PDF in the cache and opens the share sheet, then deletes the file. Nothing is sent anywhere by the app itself. */
async function sharePdf(html: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html });
  try {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title, UTI: 'com.adobe.pdf' });
  } finally {
    try {
      new File(uri).delete();
    } catch {
      // Already gone; the system clears the cache if this fails.
    }
  }
}

export function shareMeetingPdf(meeting: Meeting, child: Child, today: string): Promise<void> {
  return sharePdf(meetingHtml(meeting, child, today, deviceLocale()), 'Share meeting summary');
}

export function shareClaimsPdf(claims: readonly Claim[], child: Child, currency: string, from: string, to: string): Promise<void> {
  return sharePdf(claimsHtml(claims, child, currency, from, to, deviceLocale()), 'Share claims table');
}
