import { assertDateKey, assertTime } from './dates.ts';
import { MAX_MONEY_MINOR } from './money.ts';
import {
  ACTION_STATUSES, CLAIM_STATUSES, CURRENCIES, INCIDENT_STATUSES, LEARNED_VIA, MAX_ACTIONS_PER_MEETING, MAX_NAME, MAX_NOTE, MAX_SHORT,
  MAX_TEXT, MEETING_TYPES, OWNER_ROLES, ROLES, type ActionItem, type Attendee, type Child, type Claim, type Incident, type Meeting,
  type Settings,
} from './types.ts';

interface TextRule { readonly required?: boolean; readonly max?: number }

/** Trims text, enforces a length cap and rejects control characters other than newlines. */
export function cleanText(value: string, label: string, rule: TextRule = {}): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const text = value.trim();
  if (rule.required && !text) throw new RangeError(`${label} is required`);
  if (text.length > (rule.max ?? MAX_TEXT)) throw new RangeError(`${label} is too long`);
  // eslint-disable-next-line no-control-regex -- rejecting control characters on purpose
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) throw new RangeError(`${label} has characters that cannot be stored`);
  return text;
}

export function cleanId(value: string, label = 'Id'): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new RangeError(`${label} is not valid`);
  return value;
}

export function intIn(value: number, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

export function oneOf<T extends string>(value: string, options: readonly T[], label: string): T {
  const found = options.find((o) => o === value);
  if (found === undefined) throw new RangeError(`${label} is not valid`);
  return found;
}

export function optionalDate(value: string | null, label: string): string | null {
  if (value === null) return null;
  try {
    return assertDateKey(value);
  } catch {
    throw new RangeError(`${label} is not a valid date`);
  }
}

function requiredDate(value: string | null, label: string): string {
  const v = optionalDate(value, label);
  if (v === null) throw new RangeError(`${label} is required`);
  return v;
}

export function makeSettings(s: Settings): Settings {
  if (typeof s.setupDone !== 'boolean') throw new RangeError('Settings are not valid');
  return { currency: oneOf(s.currency, CURRENCIES, 'Currency'), setupDone: s.setupDone };
}

export function makeChild(c: Child): Child {
  return { id: cleanId(c.id), name: cleanText(c.name, 'First name or initials', { required: true, max: MAX_NAME }) };
}

export function makeAttendees(list: readonly Attendee[]): readonly Attendee[] {
  if (!Array.isArray(list) || list.length > ROLES.length) throw new RangeError('Attendees are not valid');
  const out = list.map((a) => ({ role: oneOf(a.role, ROLES, 'Attendee role'), name: cleanText(a.name, 'Attendee name', { max: 80 }) }));
  if (new Set(out.map((a) => a.role)).size !== out.length) throw new RangeError('Each role can be listed once');
  return out;
}

export function makeActionItem(a: ActionItem): ActionItem {
  const status = oneOf(a.status, ACTION_STATUSES, 'Action status');
  const resolvedOn = optionalDate(a.resolvedOn, 'Resolved date');
  const dropReason = cleanText(a.dropReason, 'Reason', { max: MAX_TEXT });
  if (status === 'open' && (resolvedOn !== null || dropReason)) throw new RangeError('An open action has no resolved date or reason');
  if (status !== 'open' && resolvedOn === null) throw new RangeError('A finished action needs its date');
  if (status === 'done' && dropReason) throw new RangeError('A done action has no drop reason');
  if (status === 'dropped' && !dropReason) throw new RangeError('A dropped action needs a reason');
  return {
    id: cleanId(a.id), meetingId: cleanId(a.meetingId), text: cleanText(a.text, 'Action', { required: true, max: MAX_SHORT }),
    ownerRole: oneOf(a.ownerRole, OWNER_ROLES, 'Owner'), dueOn: requiredDate(a.dueOn, 'Due date'), status, resolvedOn, dropReason,
  };
}

export function makeMeeting(m: Meeting): Meeting {
  const id = cleanId(m.id);
  if (!Array.isArray(m.actions) || m.actions.length > MAX_ACTIONS_PER_MEETING) throw new RangeError('A meeting has too many action items');
  const actions = m.actions.map(makeActionItem);
  if (actions.some((a) => a.meetingId !== id)) throw new RangeError('An action item belongs to another meeting');
  if (new Set(actions.map((a) => a.id)).size !== actions.length) throw new RangeError('Action items must have different ids');
  return {
    id, childId: cleanId(m.childId), date: requiredDate(m.date, 'Meeting date'), type: oneOf(m.type, MEETING_TYPES, 'Meeting type'),
    attendees: makeAttendees(m.attendees), notes: cleanText(m.notes, 'Notes', { max: MAX_NOTE }), actions,
  };
}

export function makeIncident(i: Incident, today?: string): Incident {
  const status = oneOf(i.status, INCIDENT_STATUSES, 'Incident status');
  const closedOn = optionalDate(i.closedOn, 'Closed date');
  if (typeof i.followUpNeeded !== 'boolean') throw new RangeError('Follow-up is not valid');
  const date = requiredDate(i.date, 'Incident date');
  if (status === 'closed' && closedOn === null) throw new RangeError('A closed incident needs its closed date');
  if (closedOn !== null && closedOn < date) throw new RangeError('An incident cannot be closed before it happened');
  if (today !== undefined) {
    const limit = assertDateKey(today);
    if (date > limit) throw new RangeError('The incident date is in the future');
    if (closedOn !== null && closedOn > limit) throw new RangeError('The closed date is in the future');
  }
  if (status !== 'closed' && closedOn !== null) throw new RangeError('Only a closed incident has a closed date');
  if (status === 'followUp' && !i.followUpNeeded) throw new RangeError('A follow-up incident needs follow-up marked');
  return {
    id: cleanId(i.id), childId: cleanId(i.childId), date, time: assertTime(i.time),
    what: cleanText(i.what, 'What happened', { required: true, max: MAX_SHORT }), place: cleanText(i.place, 'Where', { max: MAX_TEXT }),
    reportedBy: oneOf(i.reportedBy, ROLES, 'Reported by'), learnedVia: oneOf(i.learnedVia, LEARNED_VIA, 'How you learned'),
    followUpNeeded: i.followUpNeeded, followUpNote: cleanText(i.followUpNote, 'Follow-up note', { max: MAX_NOTE }), status, closedOn,
  };
}

function checkClaimState(c: Claim): void {
  const unsubmitted = c.status === 'unsubmitted';
  if (unsubmitted && (c.submittedOn !== null || c.attempts !== 0 || c.reimbursedMinor !== 0 || c.outcomeOn !== null)) {
    throw new RangeError('A claim that is not submitted has no submission or reimbursement');
  }
  if (c.status === 'closed') {
    if (c.closedOn === null || !c.closeReason) throw new RangeError('A closed claim needs a date and a reason');
    return;
  }
  if (c.closedOn !== null || c.closeReason) throw new RangeError('Only a closed claim has a closing reason');
  if (unsubmitted) return;
  if (c.submittedOn === null || c.attempts < 1) throw new RangeError('A submitted claim needs its submitted date');
  if (c.status === 'resubmitted' && c.attempts < 2) throw new RangeError('A resubmitted claim has been submitted twice');
  const paidOut = c.status === 'reimbursed' || c.status === 'partly' || c.status === 'denied';
  if (paidOut && c.outcomeOn === null) throw new RangeError('A claim outcome needs its date');
  if (paidOut && c.outcomeOn !== null && c.outcomeOn < c.submittedOn) throw new RangeError('The outcome is dated before the submission');
  if (c.status === 'reimbursed' && c.reimbursedMinor < c.chargedMinor) throw new RangeError('A reimbursed claim is paid in full');
  if (c.status === 'partly' && !(c.reimbursedMinor > 0 && c.reimbursedMinor < c.chargedMinor)) throw new RangeError('A part-paid claim is paid in part');
  if ((c.status === 'denied' || c.status === 'resubmitted' || c.status === 'submitted') && c.reimbursedMinor >= c.chargedMinor) {
    throw new RangeError('That claim status does not fit a fully reimbursed amount');
  }
  if (c.status === 'submitted' && (c.reimbursedMinor !== 0 || c.outcomeOn !== null)) throw new RangeError('A first submission has no reimbursement yet');
}

export function makeClaim(c: Claim): Claim {
  const status = oneOf(c.status, CLAIM_STATUSES, 'Claim status');
  const claim: Claim = {
    id: cleanId(c.id), childId: cleanId(c.childId), serviceOn: requiredDate(c.serviceOn, 'Service date'),
    provider: cleanText(c.provider, 'Provider', { required: true, max: 60 }), service: cleanText(c.service, 'Service', { required: true, max: 80 }),
    chargedMinor: intIn(c.chargedMinor, 1, MAX_MONEY_MINOR, 'Charged amount'), paidOn: optionalDate(c.paidOn, 'Paid date'),
    submittedOn: optionalDate(c.submittedOn, 'Submitted date'), attempts: intIn(c.attempts, 0, 99, 'Submission count'),
    reimbursedMinor: intIn(c.reimbursedMinor, 0, MAX_MONEY_MINOR, 'Reimbursed amount'), outcomeOn: optionalDate(c.outcomeOn, 'Outcome date'),
    status, followUpOn: optionalDate(c.followUpOn, 'Follow-up date'), closedOn: optionalDate(c.closedOn, 'Closed date'),
    closeReason: cleanText(c.closeReason, 'Reason', { max: MAX_TEXT }),
  };
  if (claim.submittedOn !== null && claim.submittedOn < claim.serviceOn) throw new RangeError('The submitted date is before the service date');
  checkClaimState(claim);
  return claim;
}
