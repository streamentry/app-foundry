import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { dateKey } from '../domain/dates';
import { summarizeJob } from '../domain/drying';
import { reportHtml } from '../domain/reportHtml';
import { loadAll } from './files';

/** Builds the drying-log PDF for one job and opens the share sheet. Throws if the job no longer exists. */
export async function shareJobReport(jobId: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const data = await loadAll();
  const job = data.jobs.find((j) => j.id === jobId);
  if (!job) throw new Error('This job is no longer in your records.');
  const today = dateKey(new Date());
  const summary = summarizeJob(job, data.rooms, data.points, data.readings, data.equipment, today);
  const html = reportHtml(summary, data.readings.filter((r) => r.jobId === jobId), today, new Date().toISOString());
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share drying log', UTI: 'com.adobe.pdf' });
}
