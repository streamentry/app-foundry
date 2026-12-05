/**
 * Change order lifecycle. DRAFT -> SENT -> APPROVED or REJECTED. Any change order that is not void can
 * be voided with a reason. Only drafts can be edited or deleted; everything else is corrected with a
 * new change order. Numbers come from a per-project counter that only goes up, and deleted drafts leave
 * a tombstone so their number is skipped for good.
 */
import { assertDateKey, type DateKey } from './dates.ts';
import { MAX_NUMBER, type ApprovalRecord, type ChangeOrder, type Project, type Status, type Tombstone } from './types.ts';
import {
  makeApproval, makeChangeOrder, makeProject, makeRejection, makeTombstone, makeVoid,
} from './validate.ts';

/** Allowed next statuses for each status. Void is terminal. */
export const TRANSITIONS: Readonly<Record<Status, readonly Status[]>> = {
  draft: ['sent', 'void'],
  sent: ['approved', 'rejected', 'void'],
  approved: ['void'],
  rejected: ['void'],
  void: [],
};

export function canTransition(from: Status, to: Status): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Only drafts can change content. Sent, approved, rejected and void change orders are read-only. */
export function isEditable(co: Pick<ChangeOrder, 'status'>): boolean {
  return co.status === 'draft';
}

function assertTransition(co: ChangeOrder, to: Status): void {
  if (!canTransition(co.status, to)) {
    throw new RangeError(
      co.status === 'void'
        ? 'A void change order cannot change status'
        : `A ${co.status} change order cannot become ${to}`,
    );
  }
}

export function formatCoNumber(n: number): string {
  return `CO-${String(n).padStart(3, '0')}`;
}

export interface NewChangeOrder {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly reason: ChangeOrder['reason'];
  readonly isCredit: boolean;
  readonly timeImpactDays: number;
  readonly taxBps: number;
  readonly lines: ChangeOrder['lines'];
}

/** Takes the project's next number and advances the counter. Returns the updated project and the new draft. */
export function createChangeOrder(project: Project, input: NewChangeOrder, today: DateKey): { project: Project; co: ChangeOrder } {
  const p = makeProject(project);
  if (p.nextNumber > MAX_NUMBER) throw new RangeError('This project has used every change order number');
  const co = makeChangeOrder({
    ...input, projectId: p.id, number: p.nextNumber, status: 'draft', createdOn: today,
    sentOn: null, approval: null, rejection: null, voided: null,
  });
  return { project: { ...p, nextNumber: p.nextNumber + 1 }, co };
}

/** Replaces a draft's content. The id, number, project and status never change here. */
export function editDraft(co: ChangeOrder, input: Omit<NewChangeOrder, 'id'>): ChangeOrder {
  if (!isEditable(co)) throw new RangeError('Only a draft can be edited. Write a new change order to correct this one');
  return makeChangeOrder({ ...co, ...input });
}

export function sendChangeOrder(co: ChangeOrder, sentOn: DateKey): ChangeOrder {
  assertTransition(co, 'sent');
  if (co.lines.length === 0) throw new RangeError('Add at least one line item before sending');
  return makeChangeOrder({ ...co, status: 'sent', sentOn: assertDateKey(sentOn) });
}

export function approveChangeOrder(co: ChangeOrder, approval: ApprovalRecord): ChangeOrder {
  assertTransition(co, 'approved');
  return makeChangeOrder({ ...co, status: 'approved', approval: makeApproval(approval) });
}

export function rejectChangeOrder(co: ChangeOrder, rejectedOn: DateKey, note: string): ChangeOrder {
  assertTransition(co, 'rejected');
  return makeChangeOrder({ ...co, status: 'rejected', rejection: makeRejection({ rejectedOn, note }) });
}

export function voidChangeOrder(co: ChangeOrder, voidedOn: DateKey, reason: string): ChangeOrder {
  if (co.status === 'void') throw new RangeError('A void change order cannot change status');
  assertTransition(co, 'void');
  return makeChangeOrder({ ...co, status: 'void', voided: makeVoid({ voidedOn, reason, from: co.status }) });
}

/** Deleting is only for drafts. The returned tombstone must be stored with the deletion. */
export function deleteDraft(co: ChangeOrder, deletedOn: DateKey): Tombstone {
  if (co.status !== 'draft') throw new RangeError('Only a draft can be deleted. Void it instead and the number stays on the ledger');
  return makeTombstone({ projectId: co.projectId, number: co.number, deletedOn });
}

const contentOf = (co: ChangeOrder): string => JSON.stringify([
  co.id, co.projectId, co.number, co.title, co.description, co.reason, co.isCredit, co.timeImpactDays, co.taxBps, co.lines, co.createdOn,
]);

/**
 * Guards a storage write. Draft to draft may change content; any other write must be an allowed
 * status transition that leaves the content, number and project exactly as they were.
 */
export function assertValidUpdate(previous: ChangeOrder, next: ChangeOrder): void {
  if (previous.id !== next.id || previous.projectId !== next.projectId || previous.number !== next.number) {
    throw new RangeError('A change order number and project can never change');
  }
  if (previous.status === next.status) {
    if (previous.status !== 'draft') throw new RangeError('Only a draft can be edited');
    return;
  }
  assertTransition(previous, next.status);
  if (contentOf(previous) !== contentOf(next)) throw new RangeError('Content cannot change while the status changes');
  const history = (c: ChangeOrder) => JSON.stringify([c.sentOn, c.approval, c.rejection]);
  if (previous.status !== 'draft' && history(previous) !== history(next)) throw new RangeError('Earlier records cannot change');
}
