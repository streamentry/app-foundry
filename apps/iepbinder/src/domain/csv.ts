import { outstandingMinor } from './claims.ts';
import { plainMinor } from './money.ts';
import {
  INCIDENT_LABELS, CLAIM_LABELS, LEARNED_LABELS, MEETING_LABELS, ROLE_LABELS, type Claim, type Incident, type Meeting, type Records,
} from './types.ts';

/** CSV cell with spreadsheet formula-injection protection: = + - @ tab and CR get a leading apostrophe. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Section', 'Child', 'Date', 'Time', 'Type', 'Detail', 'Status', 'Role', 'Due', 'Paid on', 'Submitted on', 'Charged', 'Reimbursed',
  'Outstanding', 'Note',
] as const;

type Column = (typeof CSV_HEADER)[number];

function row(values: Partial<Record<Column, string>>): string[] {
  return CSV_HEADER.map((name) => values[name] ?? '');
}

function meetingRows(m: Meeting, child: string): string[][] {
  const people = m.attendees.map((a) => (a.name ? `${ROLE_LABELS[a.role]}: ${a.name}` : ROLE_LABELS[a.role])).join('; ');
  const head = row({ Section: 'Meeting', Child: child, Date: m.date, Type: MEETING_LABELS[m.type], Detail: people, Note: m.notes });
  const actions = m.actions.map((a) => row({
    Section: 'Action', Child: child, Date: m.date, Type: MEETING_LABELS[m.type], Detail: a.text, Status: a.status, Role: ROLE_LABELS[a.ownerRole],
    Due: a.dueOn, Note: a.dropReason,
  }));
  return [head, ...actions];
}

function incidentRow(i: Incident, child: string): string[] {
  const note = [i.place ? `Where: ${i.place}` : '', i.followUpNote ? `Follow-up: ${i.followUpNote}` : ''].filter(Boolean).join('. ');
  return row({
    Section: 'Incident', Child: child, Date: i.date, Time: i.time, Type: LEARNED_LABELS[i.learnedVia], Detail: i.what,
    Status: INCIDENT_LABELS[i.status], Role: ROLE_LABELS[i.reportedBy], Note: note,
  });
}

function claimRow(c: Claim, child: string): string[] {
  return row({
    Section: 'Claim', Child: child, Date: c.serviceOn, Type: c.provider, Detail: c.service, Status: CLAIM_LABELS[c.status],
    Due: c.followUpOn ?? '', 'Paid on': c.paidOn ?? '', 'Submitted on': c.submittedOn ?? '', Charged: plainMinor(c.chargedMinor),
    Reimbursed: plainMinor(c.reimbursedMinor), Outstanding: c.status === 'closed' ? '0.00' : plainMinor(outstandingMinor(c)), Note: c.closeReason,
  });
}

/** One sheet for all three tabs: meetings with their action items, incidents and claims. Amounts are plain 0.00 text. */
export function toCSV(r: Records): string {
  const names = new Map(r.children.map((c) => [c.id, c.name] as const));
  const name = (id: string): string => names.get(id) ?? '';
  const rows = [
    ...[...r.meetings].sort((a, b) => a.date.localeCompare(b.date)).flatMap((m) => meetingRows(m, name(m.childId))),
    ...[...r.incidents].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)).map((i) => incidentRow(i, name(i.childId))),
    ...[...r.claims].sort((a, b) => a.serviceOn.localeCompare(b.serviceOn)).map((c) => claimRow(c, name(c.childId))),
  ];
  return [[...CSV_HEADER], ...rows].map((cells) => cells.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
