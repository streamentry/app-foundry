/** Records for CareLedger. Money is integer cents, dates are `YYYY-MM-DD` keys. Everything here is typed by the user. */

export const BILL_STATES = ['received', 'matched', 'pay', 'question', 'paid', 'appealPrep', 'appealSent', 'decided', 'closed', 'void'] as const;
export type BillState = (typeof BILL_STATES)[number];

export const STATE_LABELS: Readonly<Record<BillState, string>> = {
  received: 'Received', matched: 'Statement matched', pay: 'To pay', question: 'Has a question', paid: 'Paid',
  appealPrep: 'Appeal prep', appealSent: 'Appeal sent', decided: 'Decided', closed: 'Closed', void: 'Void',
};

export const OUTCOMES = ['overturned', 'partly', 'upheld'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const OUTCOME_LABELS: Readonly<Record<Outcome, string>> = { overturned: 'Overturned', partly: 'Partly', upheld: 'Upheld' };

export const PAY_METHODS = ['cash', 'check', 'card', 'bank', 'other'] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
export const PAY_LABELS: Readonly<Record<PayMethod, string>> = { cash: 'Cash', check: 'Check', card: 'Card', bank: 'Bank', other: 'Other' };

export const CATEGORIES = ['transport', 'supplies', 'pharmacy', 'homeHelp', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABELS: Readonly<Record<Category, string>> = {
  transport: 'Transport', supplies: 'Supplies', pharmacy: 'Pharmacy', homeHelp: 'Home help', other: 'Other',
};

export const REPEATS = ['none', 'weekly', 'monthly'] as const;
export type Repeat = (typeof REPEATS)[number];
export const REPEAT_LABELS: Readonly<Record<Repeat, string>> = { none: 'No repeat', weekly: 'Weekly', monthly: 'Monthly' };

export const EVENT_KINDS = ['created', 'edited', 'statement', 'state', 'payment', 'appeal', 'note'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const MAX_TEXT = 500;
export const MAX_NAME = 80;
export const MAX_EVENTS = 500;
export const MAX_STEPS = 40;

export interface Settings {
  readonly currency: string;
  readonly setupDone: boolean;
}

export interface Recipient {
  readonly id: string;
  /** A first name or initials only. */
  readonly name: string;
}

/** The plan's explanation of benefits, typed in by the user. */
export interface Statement {
  readonly billedMinor: number;
  readonly allowedMinor: number;
  readonly planPaidMinor: number;
  readonly shareMinor: number;
}

/** A record of a payment the user made elsewhere. The app moves no money. */
export interface PaymentRecord {
  readonly date: string;
  readonly amountMinor: number;
  readonly method: PayMethod;
  readonly note: string;
}

export interface VoidRecord {
  readonly on: string;
  readonly reason: string;
}

export interface BillEvent {
  readonly id: string;
  readonly on: string;
  readonly kind: EventKind;
  readonly text: string;
}

export interface AppealStep {
  readonly id: string;
  readonly title: string;
  readonly done: boolean;
}

export interface Bill {
  readonly id: string;
  readonly recipientId: string | null;
  readonly provider: string;
  readonly serviceDate: string;
  readonly receivedDate: string;
  readonly billedMinor: number;
  /** What the bill asks the family to pay. */
  readonly askedMinor: number;
  readonly dueDate: string | null;
  readonly state: BillState;
  readonly statement: Statement | null;
  readonly payment: PaymentRecord | null;
  readonly outcome: Outcome | null;
  /** The appeal-by date. Entered by the user ("you set this"); the app ships no deadlines. */
  readonly appealBy: string | null;
  readonly voided: VoidRecord | null;
  readonly steps: readonly AppealStep[];
  readonly events: readonly BillEvent[];
}

export interface Expense {
  readonly id: string;
  readonly recipientId: string | null;
  readonly date: string;
  readonly category: Category;
  readonly amountMinor: number;
  /** A first name. Empty when not set. */
  readonly paidBy: string;
  readonly note: string;
}

export interface Task {
  readonly id: string;
  readonly title: string;
  readonly dueDate: string;
  readonly repeat: Repeat;
  /** Day of the month a monthly task keeps, so 31 Jan then 28 Feb returns to 31 Mar. */
  readonly anchorDay: number;
  readonly done: boolean;
  readonly doneOn: string | null;
}

export const DEFAULT_SETTINGS: Settings = { currency: 'USD', setupDone: false };
