import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { loadSessionsOn } from '../data/repository';
import { dayHtml } from '../domain/index.ts';

/** Renders the day sheet to a PDF in the cache and opens the share sheet. Returns how many sessions it holds. */
export async function shareDaySheet(date: string): Promise<number> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const sessions = (await loadSessionsOn(date)).sort((a, b) => a.number - b.number);
  const { uri } = await Print.printToFileAsync({ html: dayHtml(date, sessions) });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Share day sheet ${date}`, UTI: 'com.adobe.pdf' });
  return sessions.length;
}
