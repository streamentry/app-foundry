import { daysLeft } from './claims.ts';
import { plainMinor } from './money.ts';
import { formatSessionLabel, sessionUnits } from './session.ts';
import { CLAIM_STATUS_LABELS, SESSION_STATUS_LABELS, type Claim, type Session } from './types.ts';

/** CSV cell with spreadsheet formula-injection protection: = + - @ tab and CR get a leading apostrophe. */
export function csvCell(value: string, numeric = false): string {
  const isNumber = numeric && /^-?\d+(\.\d+)?$/.test(value);
  const guarded = !isNumber && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Type', 'Session', 'Date', 'Client code', 'Status', 'Service code', 'Timed', 'Minutes', 'Units', 'Payer', 'Amount', 'Submitted',
  'Appeal by', 'Days left', 'Denial reason', 'Write-off reason', 'Amended from', 'Amend reason',
] as const;

type Column = (typeof CSV_HEADER)[number];

/** Columns the app fills with a computed number; a negative value there is a number, not free text. */
const NUMERIC_COLUMNS: ReadonlySet<string> = new Set(['Minutes', 'Units', 'Amount', 'Days left']);

function row(values: Partial<Record<Column, string>>): string[] {
  return CSV_HEADER.map((h) => values[h] ?? '');
}

function sessionRows(s: Session, labelOf: (id: string) => string): string[][] {
  const u = sessionUnits(s, 0);
  const label = formatSessionLabel(s.number);
  const head = row({
    Type: 'Session', Session: label, Date: s.date, 'Client code': s.clientCode, Status: SESSION_STATUS_LABELS[s.status],
    Minutes: String(u.timedMinutes), Units: String(u.totalUnits), 'Amended from': s.amendedFromId ? labelOf(s.amendedFromId) : '', 'Amend reason': s.amendReason,
  });
  const timed = u.lines.map((l) => row({ Type: 'Service', Session: label, Date: s.date, 'Client code': s.clientCode, 'Service code': l.code, Timed: 'yes', Minutes: String(l.minutes), Units: u.resolved ? String(l.units) : '' }));
  const untimed = u.untimed.map((c) => row({ Type: 'Service', Session: label, Date: s.date, 'Client code': s.clientCode, 'Service code': c, Timed: 'no', Units: '1' }));
  return [head, ...timed, ...untimed];
}

function claimRow(c: Claim, today: string): string[] {
  const left = daysLeft(c.appealBy, today);
  return row({
    Type: 'Claim', Date: c.dateOfService, 'Client code': c.clientCode, Status: CLAIM_STATUS_LABELS[c.status], Payer: c.payer, Amount: plainMinor(c.amountMinor),
    Submitted: c.submittedOn, 'Appeal by': c.appealBy ?? '', 'Days left': left === null ? '' : String(left), 'Denial reason': c.denialReason, 'Write-off reason': c.writeOffReason,
  });
}

export interface CsvData {
  readonly sessions: readonly Session[];
  readonly claims: readonly Claim[];
  readonly today: string;
}

/** One sheet: sessions with their service lines, then claims. Amounts are plain 0.00 text and minutes are whole numbers. */
export function toCSV(d: CsvData): string {
  const byId = new Map(d.sessions.map((s) => [s.id, s] as const));
  const labelOf = (id: string): string => {
    const found = byId.get(id);
    return found ? formatSessionLabel(found.number) : '';
  };
  const sessions = [...d.sessions].sort((a, b) => a.number - b.number).flatMap((s) => sessionRows(s, labelOf));
  const claims = [...d.claims].sort((a, b) => a.submittedOn.localeCompare(b.submittedOn) || a.id.localeCompare(b.id)).map((c) => claimRow(c, d.today));
  return [[...CSV_HEADER], ...sessions, ...claims].map((r) => r.map((cell, i) => csvCell(cell, NUMERIC_COLUMNS.has(CSV_HEADER[i] ?? ''))).join(',')).join('\r\n') + '\r\n';
}
