import { mismatchView } from './bill.ts';
import { OUTCOME_LABELS, STATE_LABELS, type BillState, type Outcome, type Statement } from './types.ts';

/** The spoken line after a bill moves. Plain words; the screen reader reads it once the move is saved. */
export function moveMessage(to: BillState, outcome?: Outcome | null): string {
  if (to === 'decided' && outcome) return `Decided: ${OUTCOME_LABELS[outcome]}`;
  if (to === 'paid') return 'Marked paid';
  if (to === 'void') return 'Bill voided';
  if (to === 'pay') return 'Marked to pay';
  if (to === 'question') return 'Marked as having a question';
  return `Moved to ${STATE_LABELS[to]}`;
}

/** The spoken line after a statement is saved: the same difference sentence the bill shows. */
export function statementSavedMessage(askedMinor: number, statement: Statement, currency: string): string {
  return `Statement saved. ${mismatchView(askedMinor - statement.shareMinor, currency).text}`;
}

export interface ConfirmText { readonly title: string; readonly message: string; readonly action: string }

const ONE_WAY: Partial<Record<BillState, ConfirmText>> = {
  appealPrep: { title: 'Start the appeal?', message: 'The checklist opens. This bill cannot go back to Plan to pay.', action: 'Start appeal' },
  appealSent: { title: 'Mark the appeal sent?', message: 'The checklist stays editable. This cannot be moved back to Appeal prep.', action: 'Mark sent' },
  closed: { title: 'Close this bill?', message: 'Closed bills are read-only. You can still add notes.', action: 'Close bill' },
};

/** Moves the state machine cannot take back. Reversible moves (pay, question) return null. */
export function oneWayConfirm(to: BillState): ConfirmText | null {
  return ONE_WAY[to] ?? null;
}
