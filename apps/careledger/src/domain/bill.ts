import { daysBetween } from './dates.ts';
import { formatCurrency } from './money.ts';
import {
  OUTCOME_LABELS, STATE_LABELS, type AppealStep, type Bill, type BillEvent, type BillState, type EventKind, type Outcome, type PaymentRecord,
  type Statement,
} from './types.ts';
import { makeBill, makePayment, makeStatement, makeVoid, cleanText } from './validate.ts';

/** RECEIVED, MATCHED, then PAY or QUESTION. PAY ends at PAID. QUESTION runs the appeal to DECIDED then CLOSED. Open states can be voided. */
export const TRANSITIONS: Readonly<Record<BillState, readonly BillState[]>> = {
  received: ['matched', 'void'],
  matched: ['pay', 'question', 'void'],
  pay: ['paid', 'question', 'void'],
  question: ['appealPrep', 'pay', 'void'],
  appealPrep: ['appealSent', 'void'],
  appealSent: ['decided', 'void'],
  decided: ['closed', 'void'],
  paid: [],
  closed: [],
  void: [],
};

export const canTransition = (from: BillState, to: BillState): boolean => TRANSITIONS[from].includes(to);

export function assertTransition(from: BillState, to: BillState): void {
  if (!canTransition(from, to)) throw new RangeError(`A bill that is ${STATE_LABELS[from].toLowerCase()} cannot move to ${STATE_LABELS[to].toLowerCase()}`);
}

/** Paid, closed and void bills are read-only. A correction is a new note on the history. */
export const isLocked = (state: BillState): boolean => state === 'paid' || state === 'closed' || state === 'void';
export const canEditDetails = (state: BillState): boolean => !isLocked(state);
export const canEditStatement = (state: BillState): boolean => state === 'received' || state === 'matched' || state === 'pay' || state === 'question';
export const canEditAppealDate = (state: BillState): boolean => state === 'question' || state === 'appealPrep' || state === 'appealSent';
export const canEditSteps = (state: BillState): boolean => state === 'appealPrep' || state === 'appealSent' || state === 'decided';

export type Station = 0 | 1 | 2 | 3;
export const STATION_LABELS = ['Received', 'Matched', 'Appeal', 'Closed'] as const;

/** Where a bill sits on the paper trail. Void bills are listed with Closed. */
export function stationOf(state: BillState): Station {
  switch (state) {
    case 'received': return 0;
    case 'matched': case 'pay': return 1;
    case 'question': case 'appealPrep': case 'appealSent': case 'decided': return 2;
    case 'paid': case 'closed': case 'void': return 3;
  }
}

export type MismatchKind = 'more' | 'less' | 'match';

/** What the bill asks for minus your share on the plan's statement. Null until a statement is typed in. */
export function mismatchMinor(askedMinor: number, statement: Statement | null): number | null {
  return statement ? askedMinor - statement.shareMinor : null;
}

export interface MismatchView { readonly kind: MismatchKind; readonly text: string }

/** The plain-words sentence. It states the difference and never says the bill is wrong. */
export function mismatchView(mismatch: number, currency: string): MismatchView {
  if (mismatch > 0) return { kind: 'more', text: `Bill asks ${formatCurrency(mismatch, currency)} more than the statement shows` };
  if (mismatch < 0) return { kind: 'less', text: `Bill asks ${formatCurrency(-mismatch, currency)} less than the statement shows` };
  return { kind: 'match', text: 'Matches' };
}

export interface DifferenceChipView { readonly kind: MismatchKind; readonly text: string; readonly spoken: string }

/** The short row chip: "$150.50 more", "$40.00 less" or "Matches". Null until a statement is typed in. Never says the bill is wrong. */
export function differenceChip(askedMinor: number, statement: Statement | null, currency: string): DifferenceChipView | null {
  const diff = mismatchMinor(askedMinor, statement);
  if (diff === null) return null;
  const view = mismatchView(diff, currency);
  if (diff > 0) return { kind: view.kind, text: `${formatCurrency(diff, currency)} more`, spoken: view.text };
  if (diff < 0) return { kind: view.kind, text: `${formatCurrency(-diff, currency)} less`, spoken: view.text };
  return { kind: view.kind, text: 'Matches', spoken: 'Bill matches the statement' };
}

export interface DeadlineInfo {
  readonly days: number;
  readonly soon: boolean;
  readonly passed: boolean;
  readonly label: string;
}

/** Whole local days from today to a date the user set. Seven days or fewer is "Soon". */
export function deadlineInfo(date: string, today: string): DeadlineInfo {
  const days = daysBetween(today, date);
  const passed = days < 0;
  const soon = !passed && days <= 7;
  const label = passed ? `${-days} ${days === -1 ? 'day' : 'days'} past`
    : days === 0 ? 'Today' : `${days} ${days === 1 ? 'day' : 'days'} left`;
  return { days, soon, passed, label };
}

export interface NextDate { readonly date: string; readonly kind: 'due' | 'appeal' }

/** The nearest date the user set on an open bill: payment due, or appeal-by. */
export function nextDateOf(bill: Bill): NextDate | null {
  if (isLocked(bill.state)) return null;
  const candidates: NextDate[] = [];
  if (bill.dueDate) candidates.push({ date: bill.dueDate, kind: 'due' });
  if (bill.appealBy && canEditAppealDate(bill.state)) candidates.push({ date: bill.appealBy, kind: 'appeal' });
  return candidates.sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
}

/** Editable starting points with no legal content. */
export const STARTER_STEPS: readonly string[] = [
  'Call and note the reference number', 'Ask for an itemized bill', 'Gather the statement', 'Write the letter', 'Send it', 'Follow up',
];

export interface Ctx {
  readonly on: string;
  readonly id: () => string;
}

function withEvent(bill: Bill, kind: EventKind, text: string, ctx: Ctx): Bill {
  const event: BillEvent = { id: ctx.id(), on: ctx.on, kind, text };
  return makeBill({ ...bill, events: [...bill.events, event] });
}

export function startSteps(ctx: Ctx): readonly AppealStep[] {
  return STARTER_STEPS.map((title) => ({ id: ctx.id(), title, done: false }));
}

/** A new bill in RECEIVED with one history entry. */
export function newBill(fields: Omit<Bill, 'state' | 'statement' | 'payment' | 'outcome' | 'appealBy' | 'voided' | 'steps' | 'events'>, ctx: Ctx): Bill {
  const base: Bill = { ...fields, state: 'received', statement: null, payment: null, outcome: null, appealBy: null, voided: null, steps: [], events: [] };
  return withEvent(makeBill(base), 'created', 'Bill received', ctx);
}

/** Types in the plan's statement. The first statement moves RECEIVED to MATCHED. */
export function applyStatement(bill: Bill, statement: Statement, ctx: Ctx): Bill {
  if (!canEditStatement(bill.state)) throw new RangeError('The statement can no longer be changed. Add a note instead.');
  const s = makeStatement(statement);
  const first = bill.state === 'received';
  const moved: Bill = { ...bill, statement: s, state: first ? 'matched' : bill.state };
  const text = first ? 'Statement entered, matched' : 'Statement changed';
  return withEvent(moved, 'statement', text, ctx);
}

export interface AdvanceExtras {
  readonly payment?: PaymentRecord;
  readonly outcome?: Outcome;
  readonly reason?: string;
}

function checkExtras(bill: Bill, to: BillState, extras: AdvanceExtras, ctx: Ctx): Bill {
  if (to === 'paid') {
    if (!extras.payment) throw new RangeError('Enter the payment date, amount and method');
    return { ...bill, payment: makePayment(extras.payment) };
  }
  if (to === 'decided') {
    if (!extras.outcome) throw new RangeError('Choose the outcome');
    return { ...bill, outcome: extras.outcome };
  }
  if (to === 'void') return { ...bill, voided: makeVoid({ on: ctx.on, reason: extras.reason ?? '' }) };
  return bill;
}

/** Moves a bill along the paper trail. Enforces the state machine; records the move on the history. */
export function advance(bill: Bill, to: BillState, extras: AdvanceExtras, ctx: Ctx): Bill {
  assertTransition(bill.state, to);
  if (to === 'matched') throw new RangeError('Type in the statement to match this bill');
  const checked = checkExtras(bill, to, extras, ctx);
  const steps = to === 'appealPrep' && bill.steps.length === 0 ? startSteps(ctx) : bill.steps;
  const next: Bill = { ...checked, state: to, steps };
  const detail = to === 'decided' && extras.outcome ? `: ${OUTCOME_LABELS[extras.outcome]}` : to === 'void' ? `: ${checked.voided?.reason ?? ''}` : '';
  return withEvent(next, to === 'paid' ? 'payment' : 'state', `${STATE_LABELS[to]}${detail}`, ctx);
}

/** Changes the details typed in when the bill arrived. Not allowed once paid, closed or void. */
export function editDetails(bill: Bill, fields: Pick<Bill, 'recipientId' | 'provider' | 'serviceDate' | 'receivedDate' | 'billedMinor' | 'askedMinor' | 'dueDate'>, ctx: Ctx): Bill {
  if (!canEditDetails(bill.state)) throw new RangeError('This bill is read-only. Add a note instead.');
  return withEvent({ ...bill, ...fields }, 'edited', 'Bill details changed', ctx);
}

/** Sets or clears the appeal-by date. "You set this": the app ships no deadlines. */
export function setAppealBy(bill: Bill, date: string | null, ctx: Ctx): Bill {
  if (!canEditAppealDate(bill.state)) throw new RangeError('The appeal-by date can no longer be changed');
  return withEvent({ ...bill, appealBy: date }, 'appeal', date ? `Appeal-by date set to ${date}` : 'Appeal-by date cleared', ctx);
}

/** A note on any bill, including paid, closed and void ones. This is how a correction is made. */
export function addNote(bill: Bill, text: string, ctx: Ctx): Bill {
  return withEvent(bill, 'note', cleanText(text, 'Note', { required: true }), ctx);
}

function guardSteps(bill: Bill): void {
  if (!canEditSteps(bill.state)) throw new RangeError('The checklist can no longer be changed');
}

export function addStep(bill: Bill, title: string, id: string): Bill {
  guardSteps(bill);
  return makeBill({ ...bill, steps: [...bill.steps, { id, title, done: false }] });
}

export function renameStep(bill: Bill, stepId: string, title: string): Bill {
  guardSteps(bill);
  return makeBill({ ...bill, steps: bill.steps.map((s) => (s.id === stepId ? { ...s, title } : s)) });
}

export function toggleStep(bill: Bill, stepId: string): Bill {
  guardSteps(bill);
  return makeBill({ ...bill, steps: bill.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)) });
}

export function removeStep(bill: Bill, stepId: string): Bill {
  guardSteps(bill);
  return makeBill({ ...bill, steps: bill.steps.filter((s) => s.id !== stepId) });
}
