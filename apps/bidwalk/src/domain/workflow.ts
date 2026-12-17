/**
 * Bid status machine and numbering.
 *
 * draft -> presented -> accepted | declined. Any bid that is not accepted can be voided with a reason.
 * Accepted is final: the scope and price are frozen (only selections against allowances can still be
 * recorded). Changes after acceptance are not made here. Numbers come from a counter that only increases.
 */
import { assertDateKey } from './dates.ts';
import {
  MAX_NUMBER,
  type Acceptance,
  type Bid,
  type Settings,
  type Status,
  type Tombstone,
} from './types.ts';
import { bidSubtotal, type BidSummary } from './totals.ts';
import { makeAcceptance, makeBid, makeDeclined, makeTombstone, makeVoided } from './validate.ts';

export type NewBid = Pick<
  Bid,
  | 'id'
  | 'title'
  | 'client'
  | 'address'
  | 'currency'
  | 'markupBps'
  | 'contingencyBps'
  | 'taxBps'
  | 'notes'
>;

export const formatBidNumber = (n: number): string => `BW-${String(n).padStart(3, '0')}`;

/** Starts a draft with the next number. The caller stores the returned counter. */
export function createBid(
  nextNumber: number,
  input: NewBid,
  today: string,
): { bid: Bid; nextNumber: number } {
  if (!Number.isInteger(nextNumber) || nextNumber < 1 || nextNumber > MAX_NUMBER)
    throw new RangeError('No more bid numbers are available');
  const bid = makeBid({
    ...input,
    number: nextNumber,
    rooms: [],
    status: 'draft',
    createdOn: assertDateKey(today),
    presentedOn: null,
    acceptance: null,
    declined: null,
    voided: null,
  });
  return { bid, nextNumber: nextNumber + 1 };
}

export const defaultRates = (
  s: Settings,
): Pick<NewBid, 'markupBps' | 'contingencyBps' | 'taxBps'> => ({
  markupBps: s.defaultMarkupBps,
  contingencyBps: s.defaultContingencyBps,
  taxBps: 0,
});

/** Only drafts can have their rooms, lines and rates changed. A presented bid is edited by the owner before the answer. */
export const canEditScope = (bid: Bid): boolean =>
  bid.status === 'draft' || bid.status === 'presented';
/** Selections are records against the allowances; they do not change the bid total, so accepted bids still take them. */
export const canRecordSelection = (bid: Bid): boolean =>
  bid.status === 'draft' || bid.status === 'presented' || bid.status === 'accepted';
export const canDelete = (bid: Bid): boolean => bid.status === 'draft';

const TRANSITIONS: Readonly<Record<Status, readonly Status[]>> = {
  draft: ['presented', 'void'],
  presented: ['accepted', 'declined', 'void'],
  accepted: [],
  declined: ['void'],
  void: [],
};

export const nextStatuses = (bid: Bid): readonly Status[] => TRANSITIONS[bid.status];

function assertCan(bid: Bid, to: Status): void {
  if (!TRANSITIONS[bid.status].includes(to)) {
    throw new RangeError(
      bid.status === 'accepted'
        ? 'An accepted bid is final. Changes after acceptance are tracked as change orders elsewhere.'
        : `A ${bid.status} bid cannot become ${to}`,
    );
  }
}

export function presentBid(bid: Bid, today: string): Bid {
  assertCan(bid, 'presented');
  if (bidSubtotal(bid) <= 0)
    throw new RangeError('Price at least one line before presenting the bid');
  return makeBid({ ...bid, status: 'presented', presentedOn: assertDateKey(today) });
}

export function acceptBid(bid: Bid, acceptance: Acceptance): Bid {
  assertCan(bid, 'accepted');
  if (bidSubtotal(bid) <= 0)
    throw new RangeError('Price at least one line before accepting the bid');
  const made = makeAcceptance(acceptance);
  if (bid.presentedOn && made.acceptedOn < bid.presentedOn)
    throw new RangeError('Acceptance cannot be dated before the bid was presented');
  return makeBid({ ...bid, status: 'accepted', acceptance: made });
}

export function declineBid(bid: Bid, today: string, note: string): Bid {
  assertCan(bid, 'declined');
  return makeBid({
    ...bid,
    status: 'declined',
    declined: makeDeclined({ declinedOn: today, note }),
  });
}

export function voidBid(bid: Bid, today: string, reason: string): Bid {
  assertCan(bid, 'void');
  const from = bid.status as 'draft' | 'presented' | 'declined';
  return makeBid({ ...bid, status: 'void', voided: makeVoided({ voidedOn: today, reason, from }) });
}

/** The number of a deleted draft goes on record so it is never issued again. */
export function deleteDraft(bid: Bid, today: string): Tombstone {
  if (!canDelete(bid)) throw new RangeError('Only a draft can be deleted. Void a bid instead.');
  return makeTombstone({ number: bid.number, deletedOn: today });
}

const scopeOf = (bid: Bid): string =>
  JSON.stringify({
    ...bid,
    status: null,
    presentedOn: null,
    acceptance: null,
    declined: null,
    voided: null,
    rooms: bid.rooms.map((r) => ({ ...r, lines: r.lines.map((l) => ({ ...l, selection: null })) })),
  });
const selectionsOf = (bid: Bid): string =>
  JSON.stringify(bid.rooms.map((r) => r.lines.map((l) => l.selection)));
const stripStatus = (bid: Bid): string =>
  JSON.stringify({
    ...bid,
    status: null,
    presentedOn: null,
    acceptance: null,
    declined: null,
    voided: null,
  });

/**
 * Checks a save against the stored bid before it is written: identity is fixed, status moves only along the
 * machine, scope and rates change only while editable, and selections only while they can be recorded.
 */
export function assertValidUpdate(previous: Bid, next: Bid): void {
  if (
    previous.id !== next.id ||
    previous.number !== next.number ||
    previous.createdOn !== next.createdOn
  ) {
    throw new RangeError('A bid keeps its id, number and creation date');
  }
  makeBid(next);
  if (previous.status !== next.status) {
    assertCan(previous, next.status);
    if (stripStatus(previous) !== stripStatus(next))
      throw new RangeError('A status change cannot also change the bid');
    return;
  }
  if (
    previous.presentedOn !== next.presentedOn ||
    JSON.stringify(previous.acceptance) !== JSON.stringify(next.acceptance) ||
    JSON.stringify(previous.declined) !== JSON.stringify(next.declined) ||
    JSON.stringify(previous.voided) !== JSON.stringify(next.voided)
  ) {
    throw new RangeError('Status records can only change with the status');
  }
  if (scopeOf(previous) !== scopeOf(next)) {
    if (!canEditScope(previous))
      throw new RangeError(
        `A${previous.status === 'accepted' ? 'n' : ''} ${previous.status} bid is read-only`,
      );
    if (previous.currency !== next.currency && previous.rooms.some((r) => r.lines.length > 0)) {
      throw new RangeError('The currency cannot change once the bid has lines');
    }
  }
  if (selectionsOf(previous) !== selectionsOf(next) && !canRecordSelection(previous)) {
    throw new RangeError(`A ${previous.status} bid cannot take selections`);
  }
}

/** Whole-collection number rules: unique, below the counter, and never both live and deleted. */
export function assertNumberIntegrity(
  bids: readonly Bid[],
  tombstones: readonly Tombstone[],
  nextNumber: number,
): void {
  if (!Number.isInteger(nextNumber) || nextNumber < 1 || nextNumber > MAX_NUMBER + 1)
    throw new RangeError('Next bid number is out of range');
  const used = new Set<number>();
  for (const n of [...bids.map((b) => b.number), ...tombstones.map((t) => t.number)]) {
    if (used.has(n)) throw new RangeError(`Bid number ${formatBidNumber(n)} is used twice`);
    if (n >= nextNumber)
      throw new RangeError('The number counter would reuse an issued bid number');
    used.add(n);
  }
}

export interface NumberRow {
  readonly kind: 'bid' | 'deleted';
  readonly number: number;
}

/** Numbers 1..next-1 that are neither a bid nor a deleted draft (possible only after an old import). */
export function unaccountedNumbers(
  bids: readonly Bid[],
  tombstones: readonly Tombstone[],
  nextNumber: number,
): number[] {
  const seen = new Set([...bids.map((b) => b.number), ...tombstones.map((t) => t.number)]);
  return Array.from({ length: Math.max(0, nextNumber - 1) }, (_, i) => i + 1).filter(
    (n) => !seen.has(n),
  );
}

export const deletedLabel = (n: number): string => `${formatBidNumber(n)} deleted draft`;

export type BidFilter = 'all' | Status | 'over';

export interface FilterableBid {
  readonly bid: Bid;
  readonly summary: BidSummary;
}

/**
 * Narrows the home bid list. Query matches bid number, title, client, address or room names (ignoring case and
 * surrounding spaces); filter selects a status or bids whose client selections exceed their allowances. Keeps order.
 */
export function filterBidEntries<T extends FilterableBid>(
  entries: readonly T[],
  query: string,
  filter: BidFilter = 'all',
): T[] {
  const needle = query.trim().toLocaleLowerCase();
  return entries.filter(({ bid, summary }) => {
    if (filter === 'over') {
      if (summary.allowances.overageMinor <= 0) return false;
    } else if (filter !== 'all' && bid.status !== filter) {
      return false;
    }
    if (!needle) return true;
    const fields = [
      formatBidNumber(bid.number),
      bid.title,
      bid.client,
      bid.address,
      ...bid.rooms.map((r) => r.name),
    ];
    return fields.some((field) => field.toLocaleLowerCase().includes(needle));
  });
}
