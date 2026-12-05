/** Spreadsheet export of finished inspections, one row per checklist item. */
import { flattenItems } from './checklist.ts';
import { resultMap } from './inspection.ts';
import { csvCell } from './text.ts';
import { RESULT_LABELS, SEVERITY_LABELS, type Deficiency, type Inspection, type ItemResult, type Site } from './types.ts';

export const CSV_HEADER = [
  'Site', 'Address', 'Inspection date', 'Inspector', 'Checklist', 'Section', 'Item', 'Result', 'Severity', 'Note',
  'Deficiency state', 'Corrected on', 'Correction note',
] as const;

export function toCSV(
  sites: readonly Site[], inspections: readonly Inspection[], results: readonly ItemResult[], deficiencies: readonly Deficiency[],
): string {
  const siteById = new Map(sites.map((s) => [s.id, s]));
  const defByKey = new Map(deficiencies.map((d) => [`${d.inspectionId}:${d.itemKey}`, d]));
  const rows: string[][] = [[...CSV_HEADER]];
  const finished = inspections.filter((i) => i.status === 'finished')
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  for (const inspection of finished) {
    const site = siteById.get(inspection.siteId);
    if (!site) continue;
    const byKey = resultMap(results.filter((r) => r.inspectionId === inspection.id));
    for (const item of flattenItems(inspection.sections)) {
      const r = byKey.get(item.key);
      const d = defByKey.get(`${inspection.id}:${item.key}`);
      rows.push([
        site.name, site.address, inspection.date, inspection.inspector, inspection.templateName, item.sectionTitle, item.text,
        r ? RESULT_LABELS[r.result] : 'Not checked', r?.severity ? SEVERITY_LABELS[r.severity] : '', r?.note ?? '',
        d ? (d.correctedOn ? 'Corrected' : 'Open') : '', d?.correctedOn ?? '', d?.correctionNote ?? '',
      ]);
    }
  }
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
