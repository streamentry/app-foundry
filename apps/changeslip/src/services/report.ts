import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { changeOrderHtml, ledgerHtml, type ChangeOrder, type Project, type Settings, type Tombstone } from '../domain/index.ts';

/** Renders HTML to a PDF in the cache and opens the share sheet. Nothing is sent anywhere by the app itself. */
async function sharePdf(html: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title, UTI: 'com.adobe.pdf' });
}

export function shareChangeOrderPdf(co: ChangeOrder, project: Project, cos: readonly ChangeOrder[], settings: Settings): Promise<void> {
  return sharePdf(changeOrderHtml(co, project, cos, settings), `Share CO-${String(co.number).padStart(3, '0')}`);
}

export function shareLedgerPdf(
  project: Project, cos: readonly ChangeOrder[], tombstones: readonly Tombstone[], settings: Settings, today: string,
): Promise<void> {
  return sharePdf(ledgerHtml(project, cos, tombstones, settings, today), `Share ${project.name} ledger`);
}
