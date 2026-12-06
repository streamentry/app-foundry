import * as d from '../src/domain/index.ts';

export const TODAY = '2026-12-05';
export const settings = { currency: 'USD', setupDone: true };
export const child = { id: 'ch1', name: 'Sam' };
export const child2 = { id: 'ch2', name: 'Jo' };

export function action(over = {}) {
  return { id: 'a1', meetingId: 'm1', text: 'Send speech report', ownerRole: 'therapist', dueOn: '2026-12-10', status: 'open', resolvedOn: null, dropReason: '', ...over };
}

export function meeting(over = {}) {
  return {
    id: 'm1', childId: 'ch1', date: '2026-12-01', type: 'iep', attendees: [{ role: 'teacher', name: 'Ms Lee' }, { role: 'caseManager', name: '' }],
    notes: 'Goals reviewed.', actions: [action(), action({ id: 'a2', text: 'Book observation', ownerRole: 'parent', dueOn: '2026-12-02' })], ...over,
  };
}

export function incident(over = {}) {
  return {
    id: 'i1', childId: 'ch1', date: '2026-12-03', time: '14:30', what: 'Fell at recess', place: 'Playground', reportedBy: 'teacher', learnedVia: 'call',
    followUpNeeded: false, followUpNote: '', status: 'logged', closedOn: null, ...over,
  };
}

export function claim(over = {}) {
  return {
    id: 'c1', childId: 'ch1', serviceOn: '2026-11-20', provider: 'Bright Speech', service: 'Speech session', chargedMinor: 12000, paidOn: '2026-11-20',
    submittedOn: null, attempts: 0, reimbursedMinor: 0, outcomeOn: null, status: 'unsubmitted', followUpOn: null, closedOn: null, closeReason: '', ...over,
  };
}

export function fullData() {
  return {
    settings, children: [child, child2],
    meetings: [d.makeMeeting(meeting())],
    incidents: [d.makeIncident(incident()), d.makeIncident(incident({ id: 'i2', childId: 'ch2', status: 'followUp', followUpNeeded: true }))],
    claims: [d.makeClaim(claim()), d.makeClaim(claim({ id: 'c2', childId: 'ch2' }))],
  };
}
