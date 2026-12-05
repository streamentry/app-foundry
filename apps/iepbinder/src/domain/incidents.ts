import { assertDateKey } from './dates.ts';
import type { Incident, IncidentStatus } from './types.ts';
import { makeIncident } from './validate.ts';

/** LOGGED to FOLLOW_UP to CLOSED. A logged incident that needs nothing more can be closed directly. */
export const INCIDENT_TRANSITIONS: Readonly<Record<IncidentStatus, readonly IncidentStatus[]>> = {
  logged: ['followUp', 'closed'],
  followUp: ['closed'],
  closed: [],
};

export function canTransitionIncident(from: IncidentStatus, to: IncidentStatus): boolean {
  return INCIDENT_TRANSITIONS[from].includes(to);
}

export function assertIncidentTransition(from: IncidentStatus, to: IncidentStatus): void {
  if (!canTransitionIncident(from, to)) throw new RangeError('That incident cannot move to that state');
}

/** Moves an incident along its machine. Following up marks follow-up needed; closing records the date. */
export function transitionIncident(i: Incident, to: IncidentStatus, today: string): Incident {
  assertIncidentTransition(i.status, to);
  assertDateKey(today);
  if (to === 'followUp') return makeIncident({ ...i, status: 'followUp', followUpNeeded: true });
  if (today < i.date) throw new RangeError('An incident cannot be closed before it happened');
  return makeIncident({ ...i, status: 'closed', closedOn: today }, today);
}

/** Status for a newly logged incident: follow-up straight away when the toggle is on. */
export function initialIncidentStatus(followUpNeeded: boolean): IncidentStatus {
  return followUpNeeded ? 'followUp' : 'logged';
}

/** Applies an edit to a stored incident. Turning follow-up on moves a logged incident to follow-up. */
export function applyIncidentEdit(stored: Incident, edit: Incident, today: string): Incident {
  if (stored.status === 'followUp' && !edit.followUpNeeded) throw new RangeError('Close the incident instead of switching follow-up off');
  const base: Incident = { ...edit, status: stored.status, closedOn: stored.closedOn };
  if (stored.status === 'logged' && edit.followUpNeeded) return transitionIncident({ ...base, followUpNeeded: true }, 'followUp', today);
  return makeIncident(base, today);
}
