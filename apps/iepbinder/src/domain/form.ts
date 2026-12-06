import { canEditCharge } from './claims.ts';
import { initialIncidentStatus } from './incidents.ts';
import type { DecimalSep } from './decimalInput.ts';
import { parseMoney } from './money.ts';
import type {
  ActionItem, Attendee, Child, Claim, Incident, LearnedVia, Meeting, MeetingType, OwnerRole, Role,
} from './types.ts';
import { makeActionItem, makeChild, makeClaim, makeIncident, makeMeeting, optionalDate } from './validate.ts';

/** Converts the text a person typed into validated records. Every function throws a RangeError with a plain message. */

function need(value: string | null, label: string): string {
  if (!value) throw new RangeError(`Choose ${label}`);
  return value;
}

export function parseChildForm(name: string, id: string): Child {
  return makeChild({ id, name });
}

export interface MeetingForm {
  readonly date: string | null;
  readonly type: MeetingType;
  readonly attendees: readonly Attendee[];
  readonly notes: string;
}

export function parseMeetingForm(form: MeetingForm, id: string, childId: string, actions: readonly ActionItem[] = []): Meeting {
  return makeMeeting({ id, childId, date: need(form.date, 'the meeting date'), type: form.type, attendees: form.attendees, notes: form.notes, actions });
}

export interface ActionForm {
  readonly text: string;
  readonly owner: OwnerRole;
  readonly due: string | null;
}

/** A new action item is always open. */
export function parseActionForm(form: ActionForm, id: string, meetingId: string): ActionItem {
  return makeActionItem({
    id, meetingId, text: form.text, ownerRole: form.owner, dueOn: need(form.due, 'a due date'), status: 'open', resolvedOn: null, dropReason: '',
  });
}

export interface IncidentForm {
  readonly date: string | null;
  readonly time: string;
  readonly what: string;
  readonly place: string;
  readonly reportedBy: Role;
  readonly learnedVia: LearnedVia;
  readonly followUpNeeded: boolean;
  readonly followUpNote: string;
}

/** A new incident starts LOGGED, or FOLLOW_UP when follow-up is switched on. Edits go through applyIncidentEdit. */
export function parseIncidentForm(form: IncidentForm, id: string, childId: string, today?: string): Incident {
  return makeIncident({
    id, childId, date: need(form.date, 'the incident date'), time: form.time, what: form.what, place: form.place, reportedBy: form.reportedBy,
    learnedVia: form.learnedVia, followUpNeeded: form.followUpNeeded, followUpNote: form.followUpNote,
    status: initialIncidentStatus(form.followUpNeeded), closedOn: null,
  }, today);
}

export interface ClaimForm {
  readonly serviceOn: string | null;
  readonly provider: string;
  readonly service: string;
  readonly charged: string;
  readonly paidOn: string | null;
  readonly followUpOn: string | null;
}

const BLANK_CLAIM = {
  paidOn: null, submittedOn: null, attempts: 0, reimbursedMinor: 0, outcomeOn: null, status: 'unsubmitted', followUpOn: null, closedOn: null, closeReason: '',
} as const;

/** Builds a claim from the form. An existing claim keeps its status and figures; its charge locks once money is recorded. */
export function parseClaimForm(form: ClaimForm, sep: DecimalSep, id: string, childId: string, existing: Claim | null = null): Claim {
  const charged = parseMoney(form.charged, sep);
  if (charged === null) throw new RangeError('Enter the amount charged');
  if (existing && !canEditCharge(existing) && charged !== existing.chargedMinor) {
    throw new RangeError('The charge is locked once a reimbursement is recorded');
  }
  const base = existing ?? { id, childId, serviceOn: '', provider: '', service: '', chargedMinor: charged, ...BLANK_CLAIM };
  return makeClaim({
    ...base, serviceOn: need(form.serviceOn, 'the service date'), provider: form.provider, service: form.service, chargedMinor: charged,
    paidOn: optionalDate(form.paidOn, 'Paid date'), followUpOn: optionalDate(form.followUpOn, 'Follow-up date'),
  });
}

/** The total reimbursed so far, typed. Empty text is rejected so a skipped field is never read as zero. */
export function parseOutcomeForm(text: string, sep: DecimalSep): number {
  const minor = parseMoney(text, sep);
  if (minor === null) throw new RangeError('Enter the total reimbursed so far (0 if nothing was paid)');
  return minor;
}
