/** Records kept by UnitMinute. Minutes are whole integers, money is integer minor units, dates are local ISO dates. */

export const SESSION_STATUSES = ['running', 'paused', 'finished', 'logged'] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const SESSION_STATUS_LABELS: Readonly<Record<SessionStatus, string>> = {
  running: 'Running', paused: 'Paused', finished: 'Finished', logged: 'Logged',
};

export const CLAIM_STATUSES = ['submitted', 'paid', 'denied', 'appealed', 'upheld', 'writtenOff'] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];

export const CLAIM_STATUS_LABELS: Readonly<Record<ClaimStatus, string>> = {
  submitted: 'Submitted', paid: 'Paid', denied: 'Denied', appealed: 'Appealed', upheld: 'Upheld', writtenOff: 'Written off',
};

export const MAX_TEXT = 200;
export const MAX_CODE = 24;
export const MAX_CLIENT_CODE = 16;
export const MAX_LABELS = 40;
export const MAX_SEGMENTS = 60;
export const MAX_SEGMENT_MINUTES = 24 * 60;
/** A running segment older than this is flagged for review instead of being counted silently. */
export const STALE_AFTER_MINUTES = 12 * 60;
export const MAX_TIE_PICKS = 10;

/** A service label the user typed: a code text and whether its time is counted. There is no shipped code list. */
export interface ServiceLabel {
  readonly id: string;
  readonly code: string;
  readonly timed: boolean;
}

/** One stretch of time on one service. `stoppedAt` is null only while it runs. */
export interface Segment {
  readonly id: string;
  readonly code: string;
  readonly timed: boolean;
  readonly startedAt: string;
  readonly stoppedAt: string | null;
  readonly minutes: number;
  /** True when a segment ran past the review limit and its minutes were not counted. Editing the minutes clears it. */
  readonly overrun: boolean;
}

export interface Session {
  readonly id: string;
  readonly number: number;
  readonly clientCode: string;
  readonly date: string;
  readonly status: SessionStatus;
  readonly segments: readonly Segment[];
  /** Codes the user chose to receive a leftover unit when remainders tie. */
  readonly tiePicks: readonly string[];
  readonly amendedFromId: string | null;
  readonly amendReason: string;
  readonly createdAt: string;
}

export interface Claim {
  readonly id: string;
  readonly dateOfService: string;
  readonly clientCode: string;
  readonly payer: string;
  readonly amountMinor: number;
  readonly submittedOn: string;
  readonly status: ClaimStatus;
  readonly denialReason: string;
  /** Entered by the user ("you set this"). */
  readonly appealBy: string | null;
  readonly writeOffReason: string;
}

export interface Settings {
  readonly currency: string;
  readonly setupDone: boolean;
}

export interface Counters {
  readonly nextSession: number;
}

export const DEFAULT_SETTINGS: Settings = { currency: 'USD', setupDone: false };
export const DEFAULT_COUNTERS: Counters = { nextSession: 1 };
