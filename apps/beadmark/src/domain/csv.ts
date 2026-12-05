import { csvCell } from './text.ts';
import { supersededIds } from './records.ts';
import { PROCESS_LABELS, type Dataset } from './types.ts';

export const CSV_HEADER = [
  'Project', 'Joint ID', 'Date', 'Stamp ID', 'Welder', 'Process', 'Position', 'WPS reference',
  'Result', 'Defect type', 'Note', 'Record status', 'Corrects (joint, date)', 'Logged at',
] as const;

/**
 * Ticket log as CSV (CRLF rows, formula-injection safe). With a project id, only that project's tickets.
 * Every ticket is listed, including corrected originals, which are marked so a reader can see the history.
 */
export function ticketsToCSV(data: Dataset, projectId?: string): string {
  const welders = new Map(data.welders.map((w) => [w.id, w]));
  const projects = new Map(data.projects.map((p) => [p.id, p]));
  const byId = new Map(data.tickets.map((t) => [t.id, t]));
  const skip = supersededIds(data.tickets);
  const rows: string[][] = [[...CSV_HEADER]];
  const picked = data.tickets
    .filter((t) => projectId === undefined || t.projectId === projectId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.loggedAt.localeCompare(b.loggedAt) || a.id.localeCompare(b.id));
  for (const t of picked) {
    const welder = welders.get(t.welderId);
    const project = projects.get(t.projectId);
    if (!welder || !project) continue;
    const original = t.correctsId ? byId.get(t.correctsId) : undefined;
    rows.push([
      project.name, t.jointId, t.date, welder.stamp, welder.name, PROCESS_LABELS[t.process], t.position, t.wps,
      t.result, t.defect, t.note, skip.has(t.id) ? 'Replaced by a correction' : 'Counted',
      original ? `${original.jointId}, ${original.date}` : '', t.loggedAt,
    ]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
