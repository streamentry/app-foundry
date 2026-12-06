import { assertDateKey } from './dates.ts';
import { MAX_MONEY_MINOR } from './money.ts';
import {
  BILL_STATES, CATEGORIES, EVENT_KINDS, MAX_EVENTS, MAX_NAME, MAX_STEPS, MAX_TEXT, OUTCOMES, PAY_METHODS, REPEATS,
  type AppealStep, type Bill, type BillEvent, type Expense, type PaymentRecord, type Recipient, type Settings, type Statement, type Task,
  type VoidRecord,
} from './types.ts';

interface TextRule { readonly required?: boolean; readonly max?: number }

/** Trims text, enforces a length cap and rejects control characters other than newlines. */
export function cleanText(value: string, label: string, rule: TextRule = {}): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const text = value.trim();
  if (rule.required && !text) throw new RangeError(`${label} is required`);
  if (text.length > (rule.max ?? MAX_TEXT)) throw new RangeError(`${label} is too long`);
  // eslint-disable-next-line no-control-regex -- rejecting control characters on purpose
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) throw new RangeError(`${label} has characters that cannot be stored`);
  return text;
}

export function cleanId(value: string, label = 'Id'): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new RangeError(`${label} is not valid`);
  return value;
}

export function intIn(value: number, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

export function oneOf<T extends string>(value: string, options: readonly T[], label: string): T {
  const found = options.find((o) => o === value);
  if (found === undefined) throw new RangeError(`${label} is not valid`);
  return found;
}

const optionalDate = (value: string | null, label: string): string | null => {
  if (value === null || value === undefined) return null;
  try {
    return assertDateKey(value);
  } catch {
    throw new RangeError(`${label} is not a valid date`);
  }
};

const requiredDate = (value: string | null, label: string): string => {
  const date = optionalDate(value, label);
  if (date === null) throw new RangeError(`${label} is required`);
  return date;
};

export function makeSettings(s: Settings): Settings {
  const currency = cleanText(s.currency, 'Currency code', { required: true, max: 3 }).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new RangeError('Currency code is three letters, like USD');
  if (typeof s.setupDone !== 'boolean') throw new RangeError('Setup flag is not valid');
  return { currency, setupDone: s.setupDone };
}

export function makeRecipient(r: Recipient): Recipient {
  return { id: cleanId(r.id), name: cleanText(r.name, 'Name', { required: true, max: 40 }) };
}

export function makeStatement(s: Statement): Statement {
  return {
    billedMinor: intIn(s.billedMinor, 0, MAX_MONEY_MINOR, 'Statement billed amount'),
    allowedMinor: intIn(s.allowedMinor, 0, MAX_MONEY_MINOR, 'Plan allowed amount'),
    planPaidMinor: intIn(s.planPaidMinor, 0, MAX_MONEY_MINOR, 'Plan paid amount'),
    shareMinor: intIn(s.shareMinor, 0, MAX_MONEY_MINOR, 'Your share'),
  };
}

export function makePayment(p: PaymentRecord): PaymentRecord {
  return {
    date: requiredDate(p.date, 'Payment date'),
    amountMinor: intIn(p.amountMinor, 1, MAX_MONEY_MINOR, 'Payment amount'),
    method: oneOf(p.method, PAY_METHODS, 'Payment method'),
    note: cleanText(p.note, 'Note', { max: 200 }),
  };
}

export function makeVoid(v: VoidRecord): VoidRecord {
  return { on: requiredDate(v.on, 'Void date'), reason: cleanText(v.reason, 'Reason', { required: true, max: 200 }) };
}

export function makeEvent(e: BillEvent): BillEvent {
  return {
    id: cleanId(e.id), on: requiredDate(e.on, 'Event date'), kind: oneOf(e.kind, EVENT_KINDS, 'Event kind'),
    text: cleanText(e.text, 'History text', { required: true }),
  };
}

export function makeStep(s: AppealStep): AppealStep {
  if (typeof s.done !== 'boolean') throw new RangeError('Step is not valid');
  return { id: cleanId(s.id), title: cleanText(s.title, 'Step', { required: true, max: 120 }), done: s.done };
}

function uniqueIds(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Duplicate ${label}`);
}

const TERMINAL_WITH_STATEMENT = (state: string): boolean => state !== 'received' && state !== 'void';

/** The shape rules that tie a bill's state to the records it must (or must not) carry. */
function checkConsistency(b: Bill): void {
  if (TERMINAL_WITH_STATEMENT(b.state) && !b.statement) throw new RangeError('A bill past Received needs its statement');
  if ((b.state === 'paid') !== (b.payment !== null)) throw new RangeError('A payment record belongs to a paid bill only');
  if ((b.state === 'void') !== (b.voided !== null)) throw new RangeError('A void record belongs to a void bill only');
  const needsOutcome = b.state === 'decided' || b.state === 'closed';
  if (needsOutcome && !b.outcome) throw new RangeError('A decided bill needs its outcome');
  if (!needsOutcome && b.state !== 'void' && b.outcome) throw new RangeError('An outcome belongs to a decided bill only');
}

export function makeBill(b: Bill): Bill {
  const events = b.events.map(makeEvent);
  const steps = b.steps.map(makeStep);
  if (events.length > MAX_EVENTS) throw new RangeError('This bill has too many history entries');
  if (steps.length > MAX_STEPS) throw new RangeError('This bill has too many checklist steps');
  uniqueIds(events.map((e) => e.id), 'history ids');
  uniqueIds(steps.map((s) => s.id), 'step ids');
  const bill: Bill = {
    id: cleanId(b.id),
    recipientId: b.recipientId === null ? null : cleanId(b.recipientId, 'Recipient id'),
    provider: cleanText(b.provider, 'Provider', { required: true, max: MAX_NAME }),
    serviceDate: requiredDate(b.serviceDate, 'Service date'),
    receivedDate: requiredDate(b.receivedDate, 'Received date'),
    billedMinor: intIn(b.billedMinor, 0, MAX_MONEY_MINOR, 'Billed amount'),
    askedMinor: intIn(b.askedMinor, 0, MAX_MONEY_MINOR, 'Amount the bill asks for'),
    dueDate: optionalDate(b.dueDate, 'Due date'),
    state: oneOf(b.state, BILL_STATES, 'Bill state'),
    statement: b.statement === null ? null : makeStatement(b.statement),
    payment: b.payment === null ? null : makePayment(b.payment),
    outcome: b.outcome === null ? null : oneOf(b.outcome, OUTCOMES, 'Outcome'),
    appealBy: optionalDate(b.appealBy, 'Appeal-by date'),
    voided: b.voided === null ? null : makeVoid(b.voided),
    steps, events,
  };
  checkConsistency(bill);
  return bill;
}

export function makeExpense(e: Expense): Expense {
  return {
    id: cleanId(e.id),
    recipientId: e.recipientId === null ? null : cleanId(e.recipientId, 'Recipient id'),
    date: requiredDate(e.date, 'Date'),
    category: oneOf(e.category, CATEGORIES, 'Category'),
    amountMinor: intIn(e.amountMinor, 1, MAX_MONEY_MINOR, 'Amount'),
    paidBy: cleanText(e.paidBy, 'Paid by', { max: 40 }),
    note: cleanText(e.note, 'Note', { max: 200 }),
  };
}

export function makeTask(t: Task): Task {
  const dueDate = requiredDate(t.dueDate, 'Due date');
  const task: Task = {
    id: cleanId(t.id), title: cleanText(t.title, 'Title', { required: true, max: 120 }), dueDate,
    repeat: oneOf(t.repeat, REPEATS, 'Repeat'), anchorDay: intIn(t.anchorDay, 1, 31, 'Repeat day'),
    done: t.done, doneOn: optionalDate(t.doneOn, 'Done date'),
  };
  if (typeof t.done !== 'boolean') throw new RangeError('Task is not valid');
  if (task.done !== (task.doneOn !== null)) throw new RangeError('A done task needs a done date');
  return task;
}
