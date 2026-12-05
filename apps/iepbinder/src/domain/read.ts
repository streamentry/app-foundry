import type { ActionItem, Attendee, Child, Claim, Incident, Meeting, Settings } from './types.ts';
import { makeActionItem, makeChild, makeClaim, makeIncident, makeMeeting, makeSettings } from './validate.ts';

/** Strict readers for unknown JSON. Each returns a validated record or throws a RangeError. */

export type Rec = Record<string, unknown>;

export function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}
export function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}
export function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}
export function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
export function bool(r: Rec, key: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
  return v;
}
export function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}

export function readSettings(v: unknown): Settings {
  const r = asRecord(v, 'Settings');
  return makeSettings({ currency: str(r, 'currency'), setupDone: bool(r, 'setupDone') });
}

export function readChild(v: unknown): Child {
  const r = asRecord(v, 'Child');
  return makeChild({ id: str(r, 'id'), name: str(r, 'name') });
}

export function readAction(v: unknown): ActionItem {
  const r = asRecord(v, 'Action item');
  return makeActionItem({
    id: str(r, 'id'), meetingId: str(r, 'meetingId'), text: str(r, 'text'), ownerRole: str(r, 'ownerRole') as ActionItem['ownerRole'],
    dueOn: str(r, 'dueOn'), status: str(r, 'status') as ActionItem['status'], resolvedOn: nullableStr(r, 'resolvedOn'), dropReason: str(r, 'dropReason'),
  });
}

function readAttendee(v: unknown): Attendee {
  const r = asRecord(v, 'Attendee');
  return { role: str(r, 'role') as Attendee['role'], name: str(r, 'name') };
}

export function readMeeting(v: unknown): Meeting {
  const r = asRecord(v, 'Meeting');
  return makeMeeting({
    id: str(r, 'id'), childId: str(r, 'childId'), date: str(r, 'date'), type: str(r, 'type') as Meeting['type'],
    attendees: list(r, 'attendees').map(readAttendee), notes: str(r, 'notes'), actions: list(r, 'actions').map(readAction),
  });
}

export function readIncident(v: unknown, today?: string): Incident {
  const r = asRecord(v, 'Incident');
  return makeIncident({
    id: str(r, 'id'), childId: str(r, 'childId'), date: str(r, 'date'), time: str(r, 'time'), what: str(r, 'what'), place: str(r, 'place'),
    reportedBy: str(r, 'reportedBy') as Incident['reportedBy'], learnedVia: str(r, 'learnedVia') as Incident['learnedVia'],
    followUpNeeded: bool(r, 'followUpNeeded'), followUpNote: str(r, 'followUpNote'), status: str(r, 'status') as Incident['status'],
    closedOn: nullableStr(r, 'closedOn'),
  }, today);
}

export function readClaim(v: unknown): Claim {
  const r = asRecord(v, 'Claim');
  return makeClaim({
    id: str(r, 'id'), childId: str(r, 'childId'), serviceOn: str(r, 'serviceOn'), provider: str(r, 'provider'), service: str(r, 'service'),
    chargedMinor: num(r, 'chargedMinor'), paidOn: nullableStr(r, 'paidOn'), submittedOn: nullableStr(r, 'submittedOn'), attempts: num(r, 'attempts'),
    reimbursedMinor: num(r, 'reimbursedMinor'), outcomeOn: nullableStr(r, 'outcomeOn'), status: str(r, 'status') as Claim['status'],
    followUpOn: nullableStr(r, 'followUpOn'), closedOn: nullableStr(r, 'closedOn'), closeReason: str(r, 'closeReason'),
  });
}
