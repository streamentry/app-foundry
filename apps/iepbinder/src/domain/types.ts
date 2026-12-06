/** Records for one child's binder. Plain data only: no React Native or Expo imports. */

export const MAX_TEXT = 120;
export const MAX_SHORT = 280;
export const MAX_NOTE = 4000;
export const MAX_NAME = 40;
export const MAX_ACTIONS_PER_MEETING = 100;

export const ROLES = ['teacher', 'caseManager', 'therapist', 'administrator', 'other'] as const;
export type Role = (typeof ROLES)[number];
/** Who owns an action item: a school or therapy role, or the parent. */
export const OWNER_ROLES = ['parent', ...ROLES] as const;
export type OwnerRole = (typeof OWNER_ROLES)[number];
export const ROLE_LABELS: Readonly<Record<OwnerRole, string>> = {
  parent: 'Me', teacher: 'Teacher', caseManager: 'Case manager', therapist: 'Therapist', administrator: 'Administrator', other: 'Other',
};

export const MEETING_TYPES = ['iep', 'plan504', 'evaluation', 'progress', 'other'] as const;
export type MeetingType = (typeof MEETING_TYPES)[number];
export const MEETING_LABELS: Readonly<Record<MeetingType, string>> = {
  iep: 'IEP', plan504: '504', evaluation: 'Evaluation', progress: 'Progress', other: 'Other',
};

export const ACTION_STATUSES = ['open', 'done', 'dropped'] as const;
export type ActionStatus = (typeof ACTION_STATUSES)[number];
/** What a person sees: the stored status plus the date-based states of an open item. */
export type ActionDisplay = 'open' | 'dueSoon' | 'overdue' | 'done' | 'dropped';
export const ACTION_LABELS: Readonly<Record<ActionDisplay, string>> = {
  open: 'Open', dueSoon: 'Due soon', overdue: 'Overdue', done: 'Done', dropped: 'Dropped',
};

export const LEARNED_VIA = ['call', 'email', 'noteHome', 'child', 'other'] as const;
export type LearnedVia = (typeof LEARNED_VIA)[number];
export const LEARNED_LABELS: Readonly<Record<LearnedVia, string>> = {
  call: 'Call', email: 'Email', noteHome: 'Note home', child: 'My child', other: 'Other',
};

export const INCIDENT_STATUSES = ['logged', 'followUp', 'closed'] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];
export const INCIDENT_LABELS: Readonly<Record<IncidentStatus, string>> = { logged: 'Logged', followUp: 'Follow-up', closed: 'Closed' };

export const CLAIM_STATUSES = ['unsubmitted', 'submitted', 'reimbursed', 'partly', 'denied', 'resubmitted', 'closed'] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];
export const CLAIM_LABELS: Readonly<Record<ClaimStatus, string>> = {
  unsubmitted: 'Not submitted', submitted: 'Submitted', reimbursed: 'Reimbursed', partly: 'Part paid', denied: 'Denied',
  resubmitted: 'Resubmitted', closed: 'Closed',
};

/** Currencies with two minor-unit digits. Amounts are stored as integer minor units. */
export const CURRENCIES = ['USD', 'CAD', 'AUD', 'NZD', 'GBP', 'EUR', 'CHF', 'SGD'] as const;

export interface Settings {
  readonly currency: string;
  readonly setupDone: boolean;
}
export const DEFAULT_SETTINGS: Settings = { currency: 'USD', setupDone: false };

export interface Child {
  readonly id: string;
  /** A first name or initials. */
  readonly name: string;
}

export interface Attendee {
  readonly role: Role;
  /** Optional. May hold more than one name. */
  readonly name: string;
}

export interface ActionItem {
  readonly id: string;
  readonly meetingId: string;
  readonly text: string;
  readonly ownerRole: OwnerRole;
  readonly dueOn: string;
  readonly status: ActionStatus;
  /** The date it was marked done or dropped. */
  readonly resolvedOn: string | null;
  readonly dropReason: string;
}

export interface Meeting {
  readonly id: string;
  readonly childId: string;
  readonly date: string;
  readonly type: MeetingType;
  readonly attendees: readonly Attendee[];
  readonly notes: string;
  readonly actions: readonly ActionItem[];
}

export interface Incident {
  readonly id: string;
  readonly childId: string;
  readonly date: string;
  /** Local time, 24-hour HH:MM. */
  readonly time: string;
  readonly what: string;
  readonly place: string;
  readonly reportedBy: Role;
  readonly learnedVia: LearnedVia;
  readonly followUpNeeded: boolean;
  readonly followUpNote: string;
  readonly status: IncidentStatus;
  readonly closedOn: string | null;
}

export interface Claim {
  readonly id: string;
  readonly childId: string;
  readonly serviceOn: string;
  readonly provider: string;
  readonly service: string;
  readonly chargedMinor: number;
  readonly paidOn: string | null;
  readonly submittedOn: string | null;
  /** How many times the claim was submitted: 0 until first submitted, 2 after a resubmission. */
  readonly attempts: number;
  readonly reimbursedMinor: number;
  readonly outcomeOn: string | null;
  readonly status: ClaimStatus;
  readonly followUpOn: string | null;
  readonly closedOn: string | null;
  readonly closeReason: string;
}

export interface Records {
  readonly settings: Settings;
  readonly children: readonly Child[];
  readonly meetings: readonly Meeting[];
  readonly incidents: readonly Incident[];
  readonly claims: readonly Claim[];
}
