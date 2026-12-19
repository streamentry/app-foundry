import { assertDateKey } from './dates.ts';
import type { Claim, ClaimStatus } from './types.ts';
import { cleanText, intIn, makeClaim } from './validate.ts';
import { MAX_MONEY_MINOR } from './money.ts';

/** UNSUBMITTED to SUBMITTED to an outcome; DENIED or PARTLY to RESUBMITTED to an outcome; anything open to CLOSED. */
export const CLAIM_TRANSITIONS: Readonly<Record<ClaimStatus, readonly ClaimStatus[]>> = {
  unsubmitted: ['submitted', 'closed'],
  submitted: ['reimbursed', 'partly', 'denied', 'closed'],
  reimbursed: ['closed'],
  partly: ['resubmitted', 'closed'],
  denied: ['resubmitted', 'closed'],
  resubmitted: ['reimbursed', 'partly', 'denied', 'closed'],
  closed: [],
};

export function canTransitionClaim(from: ClaimStatus, to: ClaimStatus): boolean {
  return CLAIM_TRANSITIONS[from].includes(to);
}

export function assertClaimTransition(from: ClaimStatus, to: ClaimStatus): void {
  if (!canTransitionClaim(from, to)) throw new RangeError('That claim cannot move to that state');
}

/** Charged minus reimbursed, never below zero. */
export function outstandingMinor(c: Claim): number {
  return Math.max(0, c.chargedMinor - c.reimbursedMinor);
}

/** The amount paid beyond the charge. Shown as a note; it never makes the outstanding amount negative. */
export function overReimbursedMinor(c: Claim): number {
  return Math.max(0, c.reimbursedMinor - c.chargedMinor);
}

/** True while money is still expected: not paid in full and not closed. */
export function isOpenClaim(c: Claim): boolean {
  return c.status !== 'reimbursed' && c.status !== 'closed';
}

/** An open claim whose follow-up date has arrived (today or earlier). */
export function followUpDue(c: Claim, today: string): boolean {
  assertDateKey(today);
  return isOpenClaim(c) && c.followUpOn !== null && c.followUpOn <= today;
}

export function openClaimsMinor(claims: readonly Claim[]): number {
  return claims.filter(isOpenClaim).reduce((sum, c) => sum + outstandingMinor(c), 0);
}

/** Only an unpaid claim keeps its charge editable, so a recorded outcome can never disagree with it. */
export function canEditCharge(c: Claim): boolean {
  return c.status !== 'closed' && c.reimbursedMinor === 0;
}

function assertDay(on: string, today: string, label: string): string {
  assertDateKey(on);
  if (on > assertDateKey(today)) throw new RangeError(`${label} cannot be in the future`);
  return on;
}

/** UNSUBMITTED to SUBMITTED. This only records that you submitted it. */
export function submitClaim(c: Claim, on: string, today: string): Claim {
  assertClaimTransition(c.status, 'submitted');
  assertDay(on, today, 'The submitted date');
  return makeClaim({ ...c, status: 'submitted', submittedOn: on, attempts: 1 });
}

/** DENIED or PARTLY to RESUBMITTED. */
export function resubmitClaim(c: Claim, on: string, today: string): Claim {
  assertClaimTransition(c.status, 'resubmitted');
  assertDay(on, today, 'The resubmitted date');
  if (c.outcomeOn !== null && on < c.outcomeOn) throw new RangeError('A resubmission cannot be before the last outcome');
  return makeClaim({ ...c, status: 'resubmitted', submittedOn: on, attempts: c.attempts + 1 });
}

/**
 * The outcome follows from the total reimbursed so far. At or above the charge: REIMBURSED. More than before
 * but below the charge: PARTLY. No more than before: DENIED. Less than before is rejected.
 */
export function outcomeFor(c: Claim, totalMinor: number): ClaimStatus {
  if (totalMinor >= c.chargedMinor) return 'reimbursed';
  return totalMinor > c.reimbursedMinor ? 'partly' : 'denied';
}

/** Records an insurer's outcome after a submission. `totalMinor` is everything reimbursed so far for this claim. */
export function recordOutcome(c: Claim, totalMinor: number, on: string, today: string): Claim {
  if (c.status !== 'submitted' && c.status !== 'resubmitted') throw new RangeError('Submit the claim before recording an outcome');
  intIn(totalMinor, 0, MAX_MONEY_MINOR, 'Reimbursed amount');
  if (totalMinor < c.reimbursedMinor) throw new RangeError('The total cannot be less than what you already recorded');
  assertDay(on, today, 'The outcome date');
  if (c.submittedOn !== null && on < c.submittedOn) throw new RangeError('The outcome cannot be before the submission');
  const to = outcomeFor(c, totalMinor);
  assertClaimTransition(c.status, to);
  return makeClaim({ ...c, status: to, reimbursedMinor: totalMinor, outcomeOn: on });
}

/** Any open claim to CLOSED, with a reason. A closed claim keeps its figures but leaves the open total. */
export function closeClaim(c: Claim, reason: string, on: string, today: string): Claim {
  assertClaimTransition(c.status, 'closed');
  const clean = cleanText(reason, 'Reason', { required: true });
  return makeClaim({ ...c, status: 'closed', closedOn: assertDay(on, today, 'The closing date'), closeReason: clean });
}

export interface ClaimTotals {
  readonly count: number;
  readonly chargedMinor: number;
  readonly reimbursedMinor: number;
  /** Outstanding on open claims only. */
  readonly outstandingMinor: number;
}

/** Claims for one child with a service date in the inclusive range, oldest first. */
export function claimsInRange(claims: readonly Claim[], childId: string, from: string, to: string): readonly Claim[] {
  assertDateKey(from);
  assertDateKey(to);
  if (from > to) throw new RangeError('The start date is after the end date');
  return claims
    .filter((c) => c.childId === childId && c.serviceOn >= from && c.serviceOn <= to)
    .sort((a, b) => a.serviceOn.localeCompare(b.serviceOn) || a.id.localeCompare(b.id));
}

export function claimTotals(claims: readonly Claim[]): ClaimTotals {
  return {
    count: claims.length,
    chargedMinor: claims.reduce((s, c) => s + c.chargedMinor, 0),
    reimbursedMinor: claims.reduce((s, c) => s + c.reimbursedMinor, 0),
    outstandingMinor: openClaimsMinor(claims),
  };
}
