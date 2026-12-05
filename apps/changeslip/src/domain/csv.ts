import { formatRatePercent, plainMinor } from './money.ts';
import { countsTowardSum, totalsOf } from './ledger.ts';
import { METHOD_LABELS, REASON_LABELS, STATUS_LABELS, type ChangeOrder, type Project, type Tombstone } from './types.ts';
import { formatCoNumber } from './workflow.ts';

/** CSV cell with spreadsheet formula-injection protection (= + - @ tab and CR get a leading apostrophe). */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Project', 'Client', 'Currency', 'CO number', 'Title', 'Reason', 'Status', 'Direction', 'Lines', 'Subtotal',
  'Tax rate %', 'Tax', 'Total', 'Counts toward revised sum', 'Time impact days', 'Created', 'Sent', 'Approver',
  'Approved on', 'Approval method', 'Approval note', 'Rejected on', 'Rejection note', 'Voided on', 'Void reason',
] as const;

/** Amounts are unsigned magnitudes with a Direction column, so no cell starts with a minus sign. */
function coRow(project: Project, co: ChangeOrder): string[] {
  const t = totalsOf(co);
  return [
    project.name, project.client, project.currency, formatCoNumber(co.number), co.title, REASON_LABELS[co.reason],
    STATUS_LABELS[co.status], co.isCredit ? 'Credit' : 'Addition', String(co.lines.length), plainMinor(t.subtotal),
    formatRatePercent(co.taxBps), plainMinor(t.tax), plainMinor(t.total), countsTowardSum(co) ? 'Yes' : 'No',
    String(co.timeImpactDays), co.createdOn, co.sentOn ?? '', co.approval?.approverName ?? '', co.approval?.approvedOn ?? '',
    co.approval ? METHOD_LABELS[co.approval.method] : '', co.approval?.note ?? '', co.rejection?.rejectedOn ?? '',
    co.rejection?.note ?? '', co.voided?.voidedOn ?? '', co.voided?.reason ?? '',
  ];
}

function deletedRow(project: Project, t: Tombstone): string[] {
  const row: string[] = CSV_HEADER.map(() => '');
  row[0] = project.name;
  row[1] = project.client;
  row[2] = project.currency;
  row[3] = formatCoNumber(t.number);
  row[6] = 'DELETED DRAFT';
  row[15] = t.deletedOn;
  return row;
}

export function toCSV(projects: readonly Project[], cos: readonly ChangeOrder[], tombstones: readonly Tombstone[]): string {
  const rows: string[][] = [[...CSV_HEADER]];
  for (const project of [...projects].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))) {
    const mine = [
      ...cos.filter((c) => c.projectId === project.id).map((co) => ({ number: co.number, row: coRow(project, co) })),
      ...tombstones.filter((t) => t.projectId === project.id).map((t) => ({ number: t.number, row: deletedRow(project, t) })),
    ].sort((a, b) => a.number - b.number);
    for (const m of mine) rows.push(m.row);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
