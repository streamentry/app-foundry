import {
  makeActionItem, makeChild, makeClaim, makeIncident, makeMeeting, makeSettings, type ActionItem, type Attendee, type Child, type Claim,
  type Incident, type Meeting, type Settings,
} from '../domain/index.ts';
import type { Txn } from './db';

/** Row shapes as stored, and the mappers between rows and validated domain records. Every read goes back through `make*`. */

export interface SettingsRow { currency: string; setup_done: number }
export interface ChildRow { id: string; name: string }
export interface MeetingRow { id: string; child_id: string; date: string; type: string; attendees: string; notes: string }
export interface ActionRow {
  id: string; meeting_id: string; text: string; owner_role: string; due_on: string; status: string; resolved_on: string | null; drop_reason: string;
}
export interface IncidentRow {
  id: string; child_id: string; date: string; time: string; what: string; place: string; reported_by: string; learned_via: string;
  follow_up_needed: number; follow_up_note: string; status: string; closed_on: string | null;
}
export interface ClaimRow {
  id: string; child_id: string; service_on: string; provider: string; service: string; charged_minor: number; paid_on: string | null;
  submitted_on: string | null; attempts: number; reimbursed_minor: number; outcome_on: string | null; status: string; follow_up_on: string | null;
  closed_on: string | null; close_reason: string;
}

export const toSettings = (r: SettingsRow): Settings => makeSettings({ currency: r.currency, setupDone: r.setup_done === 1 });
export const toChild = (r: ChildRow): Child => makeChild({ id: r.id, name: r.name });

export function toAction(r: ActionRow): ActionItem {
  return makeActionItem({
    id: r.id, meetingId: r.meeting_id, text: r.text, ownerRole: r.owner_role as ActionItem['ownerRole'], dueOn: r.due_on,
    status: r.status as ActionItem['status'], resolvedOn: r.resolved_on, dropReason: r.drop_reason,
  });
}

function parseAttendees(text: string): readonly Attendee[] {
  const raw: unknown = JSON.parse(text);
  if (!Array.isArray(raw)) throw new RangeError('Stored attendees are not valid');
  return raw.map((a: unknown) => {
    const rec = (typeof a === 'object' && a !== null ? a : {}) as Record<string, unknown>;
    return { role: rec.role as Attendee['role'], name: typeof rec.name === 'string' ? rec.name : '' };
  });
}

export function toMeeting(r: MeetingRow, actions: readonly ActionRow[]): Meeting {
  return makeMeeting({
    id: r.id, childId: r.child_id, date: r.date, type: r.type as Meeting['type'], attendees: parseAttendees(r.attendees), notes: r.notes,
    actions: actions.map(toAction),
  });
}

export function toIncident(r: IncidentRow): Incident {
  return makeIncident({
    id: r.id, childId: r.child_id, date: r.date, time: r.time, what: r.what, place: r.place, reportedBy: r.reported_by as Incident['reportedBy'],
    learnedVia: r.learned_via as Incident['learnedVia'], followUpNeeded: r.follow_up_needed === 1, followUpNote: r.follow_up_note,
    status: r.status as Incident['status'], closedOn: r.closed_on,
  });
}

export function toClaim(r: ClaimRow): Claim {
  return makeClaim({
    id: r.id, childId: r.child_id, serviceOn: r.service_on, provider: r.provider, service: r.service, chargedMinor: r.charged_minor, paidOn: r.paid_on,
    submittedOn: r.submitted_on, attempts: r.attempts, reimbursedMinor: r.reimbursed_minor, outcomeOn: r.outcome_on,
    status: r.status as Claim['status'], followUpOn: r.follow_up_on, closedOn: r.closed_on, closeReason: r.close_reason,
  });
}

export async function writeSettings(txn: Txn, s: Settings): Promise<void> {
  await txn.runAsync(
    'INSERT INTO settings (id, currency, setup_done) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET currency=excluded.currency, setup_done=excluded.setup_done',
    [s.currency, s.setupDone ? 1 : 0],
  );
}

export async function insertChild(txn: Txn, c: Child, createdAt: string): Promise<void> {
  await txn.runAsync(
    'INSERT INTO children (id, name, created_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name',
    [c.id, c.name, createdAt],
  );
}

export async function insertAction(txn: Txn, a: ActionItem, position: number): Promise<void> {
  await txn.runAsync(
    'INSERT INTO actions (id, meeting_id, position, text, owner_role, due_on, status, resolved_on, drop_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [a.id, a.meetingId, position, a.text, a.ownerRole, a.dueOn, a.status, a.resolvedOn, a.dropReason],
  );
}

export async function updateAction(txn: Txn, a: ActionItem): Promise<void> {
  await txn.runAsync(
    'UPDATE actions SET text=?, owner_role=?, due_on=?, status=?, resolved_on=?, drop_reason=? WHERE id=?',
    [a.text, a.ownerRole, a.dueOn, a.status, a.resolvedOn, a.dropReason, a.id],
  );
}

export async function insertMeeting(txn: Txn, m: Meeting): Promise<void> {
  await txn.runAsync('INSERT INTO meetings (id, child_id, date, type, attendees, notes) VALUES (?, ?, ?, ?, ?, ?)', [m.id, m.childId, m.date, m.type, JSON.stringify(m.attendees), m.notes]);
  let position = 0;
  for (const a of m.actions) {
    await insertAction(txn, a, position);
    position += 1;
  }
}

export async function insertIncident(txn: Txn, i: Incident): Promise<void> {
  await txn.runAsync(
    `INSERT INTO incidents (id, child_id, date, time, what, place, reported_by, learned_via, follow_up_needed, follow_up_note, status, closed_on)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [i.id, i.childId, i.date, i.time, i.what, i.place, i.reportedBy, i.learnedVia, i.followUpNeeded ? 1 : 0, i.followUpNote, i.status, i.closedOn],
  );
}

export async function updateIncident(txn: Txn, i: Incident): Promise<void> {
  await txn.runAsync(
    `UPDATE incidents SET date=?, time=?, what=?, place=?, reported_by=?, learned_via=?, follow_up_needed=?, follow_up_note=?, status=?, closed_on=? WHERE id=?`,
    [i.date, i.time, i.what, i.place, i.reportedBy, i.learnedVia, i.followUpNeeded ? 1 : 0, i.followUpNote, i.status, i.closedOn, i.id],
  );
}

export async function insertClaim(txn: Txn, c: Claim): Promise<void> {
  await txn.runAsync(
    `INSERT INTO claims (id, child_id, service_on, provider, service, charged_minor, paid_on, submitted_on, attempts, reimbursed_minor, outcome_on, status,
       follow_up_on, closed_on, close_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [c.id, c.childId, c.serviceOn, c.provider, c.service, c.chargedMinor, c.paidOn, c.submittedOn, c.attempts, c.reimbursedMinor, c.outcomeOn, c.status,
      c.followUpOn, c.closedOn, c.closeReason],
  );
}

export async function updateClaim(txn: Txn, c: Claim): Promise<void> {
  await txn.runAsync(
    `UPDATE claims SET service_on=?, provider=?, service=?, charged_minor=?, paid_on=?, submitted_on=?, attempts=?, reimbursed_minor=?, outcome_on=?,
       status=?, follow_up_on=?, closed_on=?, close_reason=? WHERE id=?`,
    [c.serviceOn, c.provider, c.service, c.chargedMinor, c.paidOn, c.submittedOn, c.attempts, c.reimbursedMinor, c.outcomeOn, c.status, c.followUpOn,
      c.closedOn, c.closeReason, c.id],
  );
}
