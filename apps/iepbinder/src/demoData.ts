import { addDays } from './domain/dates.ts';
import type { ActionItem, Claim, Incident, Meeting, Records } from './domain/types.ts';

const CHILD_ID = 'demo-child';

/** The id of the demo child, so the app can select it. */
export const DEMO_CHILD_ID = CHILD_ID;

function action(meetingId: string, n: number, text: string, ownerRole: ActionItem['ownerRole'], dueOn: string, doneOn: string | null): ActionItem {
  return { id: `demo-a${n}`, meetingId, text, ownerRole, dueOn, status: doneOn ? 'done' : 'open', resolvedOn: doneOn, dropReason: '' };
}

function claim(n: number, over: Partial<Claim> & Pick<Claim, 'serviceOn' | 'provider' | 'service' | 'chargedMinor' | 'status'>): Claim {
  return {
    id: `demo-c${n}`, childId: CHILD_ID, paidOn: over.serviceOn, submittedOn: null, attempts: 0, reimbursedMinor: 0, outcomeOn: null,
    followUpOn: null, closedOn: null, closeReason: '', ...over,
  };
}

/** One fictional child with a believable month of binder records, all dated relative to `today` (YYYY-MM-DD). */
export function demoRecords(today: string): Records {
  const ago = (days: number): string => addDays(today, -days);
  const ahead = (days: number): string => addDays(today, days);

  const iep: Meeting = {
    id: 'demo-m1', childId: CHILD_ID, date: ago(21), type: 'iep',
    attendees: [{ role: 'teacher', name: 'Ms. Rivera' }, { role: 'caseManager', name: 'Mr. Okafor' }, { role: 'therapist', name: 'Ms. Chen' }, { role: 'administrator', name: 'Dr. Patel' }],
    notes: 'Annual review. Reading and speech goals updated. Team agreed on a mid-year check-in.',
    actions: [
      action('demo-m1', 1, 'Send updated speech goals in writing', 'caseManager', ago(14), ago(15)),
      action('demo-m1', 2, 'Share classroom reading log', 'teacher', ago(3), null),
      action('demo-m1', 3, 'Book a classroom observation', 'parent', ahead(5), null),
    ],
  };
  const plan: Meeting = {
    id: 'demo-m2', childId: CHILD_ID, date: ago(12), type: 'plan504',
    attendees: [{ role: 'teacher', name: 'Mr. Alvarez' }, { role: 'administrator', name: 'Ms. Brooks' }],
    notes: 'Progress check on classroom accommodations. Extra time on tests is working well.',
    actions: [
      action('demo-m2', 4, 'Confirm seating change with all teachers', 'administrator', ahead(2), null),
      action('demo-m2', 5, 'Send home weekly progress note', 'teacher', ahead(9), null),
    ],
  };
  const evaluation: Meeting = {
    id: 'demo-m3', childId: CHILD_ID, date: ago(40), type: 'evaluation',
    attendees: [{ role: 'therapist', name: 'Ms. Nguyen' }, { role: 'caseManager', name: 'Mr. Okafor' }],
    notes: 'Evaluation results shared. Written report to follow.',
    actions: [action('demo-m3', 6, 'Request the written evaluation report', 'parent', ago(30), ago(33))],
  };

  const incidents: Incident[] = [
    {
      id: 'demo-i1', childId: CHILD_ID, date: ago(4), time: '13:20', what: 'Left class without telling the teacher during a transition', place: 'Hallway',
      reportedBy: 'teacher', learnedVia: 'call', followUpNeeded: true, followUpNote: 'Ask the team for a transition plan.', status: 'followUp', closedOn: null,
    },
    {
      id: 'demo-i2', childId: CHILD_ID, date: ago(16), time: '10:05', what: 'Missed a speech session because the room was in use', place: 'Therapy room',
      reportedBy: 'therapist', learnedVia: 'email', followUpNeeded: true, followUpNote: 'Session made up the next week.', status: 'closed', closedOn: ago(9),
    },
    {
      id: 'demo-i3', childId: CHILD_ID, date: ago(26), time: '15:40', what: 'Bumped knee at recess; ice pack given', place: 'Playground',
      reportedBy: 'teacher', learnedVia: 'noteHome', followUpNeeded: false, followUpNote: '', status: 'logged', closedOn: null,
    },
  ];

  const claims: Claim[] = [
    claim(1, { serviceOn: ago(5), provider: 'Lakeside Therapy', service: 'Speech therapy session', chargedMinor: 9500, status: 'unsubmitted' }),
    claim(2, { serviceOn: ago(19), provider: 'Lakeside Therapy', service: 'Occupational therapy', chargedMinor: 11000, submittedOn: ago(17), attempts: 1, status: 'submitted', followUpOn: ago(2) }),
    claim(3, { serviceOn: ago(33), provider: 'Lakeside Therapy', service: 'Speech therapy session', chargedMinor: 9500, submittedOn: ago(31), attempts: 1, reimbursedMinor: 6000, outcomeOn: ago(15), status: 'partly' }),
    claim(4, { serviceOn: ago(47), provider: 'Lakeside Therapy', service: 'Occupational therapy', chargedMinor: 11000, submittedOn: ago(45), attempts: 1, reimbursedMinor: 11000, outcomeOn: ago(28), status: 'reimbursed' }),
  ];

  return {
    settings: { currency: 'USD', setupDone: true },
    children: [{ id: CHILD_ID, name: 'Maya' }],
    meetings: [iep, plan, evaluation],
    incidents,
    claims,
  };
}
