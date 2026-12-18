import { daysBetween } from './dates.ts';
import { plainMinor } from './money.ts';
import { CLAIM_STATUS_LABELS, type Claim, type ClaimStatus } from './types.ts';
import { assertDateKey } from './dates.ts';
import { cleanText, makeClaim } from './validate.ts';

/** SUBMITTED to PAID or DENIED; DENIED to APPEALED; APPEALED to PAID or UPHELD; DENIED or UPHELD to WRITTEN_OFF. */
const TRANSITIONS: Readonly<Record<ClaimStatus, readonly ClaimStatus[]>> = {
  submitted: ['paid', 'denied'],
  denied: ['appealed', 'writtenOff'],
  appealed: ['paid', 'upheld'],
  upheld: ['writtenOff'],
  paid: [],
  writtenOff: [],
};

export function claimTransitions(from: ClaimStatus): readonly ClaimStatus[] {
  return TRANSITIONS[from];
}

export function assertClaimTransition(from: ClaimStatus, to: ClaimStatus): void {
  if (!TRANSITIONS[from].includes(to)) throw new RangeError(`A ${from} claim cannot become ${to}`);
}

export function newClaim(
  c: Omit<Claim, 'status' | 'denialReason' | 'appealBy' | 'writeOffReason'>,
): Claim {
  return makeClaim({
    ...c,
    status: 'submitted',
    denialReason: '',
    appealBy: null,
    writeOffReason: '',
  });
}

export function markPaid(c: Claim): Claim {
  assertClaimTransition(c.status, 'paid');
  return makeClaim({ ...c, status: 'paid' });
}

/** The denial reason is free text. The appeal-by date is whatever the user sets ("you set this"). */
export function denyClaim(
  c: Claim,
  input: { readonly reason: string; readonly appealBy: string | null },
): Claim {
  assertClaimTransition(c.status, 'denied');
  return makeClaim({
    ...c,
    status: 'denied',
    denialReason: input.reason,
    appealBy: input.appealBy,
  });
}

export function appealClaim(c: Claim, input: { readonly appealBy: string | null }): Claim {
  assertClaimTransition(c.status, 'appealed');
  return makeClaim({ ...c, status: 'appealed', appealBy: input.appealBy ?? c.appealBy });
}

export function upholdClaim(c: Claim): Claim {
  assertClaimTransition(c.status, 'upheld');
  return makeClaim({ ...c, status: 'upheld' });
}

export function writeOffClaim(c: Claim, reason: string): Claim {
  assertClaimTransition(c.status, 'writtenOff');
  const text = cleanText(reason, 'Reason', { required: true, max: 200 });
  return makeClaim({ ...c, status: 'writtenOff', writeOffReason: text });
}

/** Sum of amounts of DENIED and APPEALED claims. */
export function outstandingMinor(claims: readonly Claim[]): number {
  return claims.reduce(
    (n, c) => (c.status === 'denied' || c.status === 'appealed' ? n + c.amountMinor : n),
    0,
  );
}

/** Local calendar days from today to the date the user set. Negative means it has passed. Null when no date is set. */
export function daysLeft(appealBy: string | null, today: string): number | null {
  if (appealBy === null) return null;
  return daysBetween(assertDateKey(today), appealBy);
}

export function isOpenForAppeal(c: Claim): boolean {
  return c.status === 'denied' || c.status === 'appealed';
}

export interface AppealDeadlines {
  readonly past: number;
  readonly dueSoon: number;
}

/**
 * Counts open claims whose appeal-by date has passed, or falls within the next `windowDays` local days
 * (today included). Claims without a date, and claims that are not open, are ignored.
 */
export function appealDeadlines(
  claims: readonly Claim[],
  today: string,
  windowDays = 7,
): AppealDeadlines {
  if (!Number.isSafeInteger(windowDays) || windowDays < 0) {
    throw new RangeError('windowDays must be a non-negative safe integer');
  }
  assertDateKey(today);
  return claims.reduce<AppealDeadlines>(
    (acc, c) => {
      if (!isOpenForAppeal(c) || c.appealBy === null) return acc;
      const left = daysLeft(c.appealBy, today);
      if (left === null) return acc;
      if (left < 0) return { ...acc, past: acc.past + 1 };
      if (left <= windowDays) return { ...acc, dueSoon: acc.dueSoon + 1 };
      return acc;
    },
    { past: 0, dueSoon: 0 },
  );
}

/** Open claims first with the nearest appeal-by date, then the rest newest first. */
export function sortClaims(claims: readonly Claim[]): Claim[] {
  const rank = (c: Claim): number =>
    isOpenForAppeal(c) ? 0 : c.status === 'submitted' ? 1 : c.status === 'upheld' ? 2 : 3;
  return [...claims].sort((a, b) => {
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (rank(a) === 0)
      return (
        (a.appealBy ?? '9999-12-31').localeCompare(b.appealBy ?? '9999-12-31') ||
        a.id.localeCompare(b.id)
      );
    return b.submittedOn.localeCompare(a.submittedOn) || a.id.localeCompare(b.id);
  });
}

export type ClaimFilter = 'all' | ClaimStatus;

/**
 * Narrows the claims list. Query matches client code, payer, service/submitted/appeal dates, denial or write-off
 * notes, status word or amount (plain cents text); `filter` limits to one status. Results keep the input order.
 */
export function filterClaims(
  claims: readonly Claim[],
  query: string,
  filter: ClaimFilter = 'all',
): Claim[] {
  const needle = query.trim().toLocaleLowerCase();
  return claims.filter((c) => {
    if (filter !== 'all' && c.status !== filter) return false;
    if (!needle) return true;
    const fields = [
      c.clientCode,
      c.payer,
      c.dateOfService,
      c.submittedOn,
      c.appealBy ?? '',
      c.denialReason,
      c.writeOffReason,
      CLAIM_STATUS_LABELS[c.status],
      plainMinor(c.amountMinor),
    ];
    return fields.some((field) => field.toLocaleLowerCase().includes(needle));
  });
}
