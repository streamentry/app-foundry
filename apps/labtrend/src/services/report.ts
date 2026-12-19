import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { isRTL, locale, t } from '../i18n';
import { fail, summaryHtml, type SummaryInput } from '../domain/index.ts';

/** Renders the one-page summary to a PDF in the cache and opens the share sheet. Nothing is sent by the app itself. */
export async function shareSummaryPdf(input: SummaryInput): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) fail('sharingUnavailable');
  const { uri } = await Print.printToFileAsync({ html: summaryHtml({ ...input, strings: t, lang: locale, rtl: isRTL }) });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: t.shareSummaryTitle, UTI: 'com.adobe.pdf' });
}
