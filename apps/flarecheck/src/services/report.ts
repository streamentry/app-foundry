import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getInspection, listDeficiencies, listResults, listSites } from '../data/repository';
import { buildReportHtml } from '../domain/report.ts';

/** Builds the inspection report, prints it to a PDF on the device and opens the share sheet. */
export async function shareReportPdf(inspectionId: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
  const inspection = await getInspection(inspectionId);
  if (!inspection) throw new Error('This inspection is no longer in your records.');
  const [sites, results, deficiencies] = await Promise.all([listSites(), listResults(inspectionId), listDeficiencies()]);
  const site = sites.find((s) => s.id === inspection.siteId);
  if (!site) throw new Error('The site for this inspection is no longer in your records.');
  const html = buildReportHtml({ site, inspection, results, deficiencies: deficiencies.filter((d) => d.inspectionId === inspectionId) });
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share inspection report', UTI: 'com.adobe.pdf' });
}
