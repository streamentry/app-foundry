/** CabQuote domain types. Money is integer cents, quantities are integer hundredths, rates are basis points. */

export const LINE_KINDS = ['labor', 'parts', 'fee'] as const;
export type LineKind = (typeof LINE_KINDS)[number];
export const KIND_LABELS: Readonly<Record<LineKind, string>> = { labor: 'Labor', parts: 'Parts', fee: 'Fee' };

export const QUOTE_STATUSES = ['draft', 'sent', 'accepted', 'declined', 'invoiced', 'void'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const ACCEPT_METHODS = ['inPerson', 'text', 'email', 'phone', 'other'] as const;
export type AcceptMethod = (typeof ACCEPT_METHODS)[number];
export const ACCEPT_LABELS: Readonly<Record<AcceptMethod, string>> = {
  inPerson: 'In person', text: 'Text', email: 'Email', phone: 'Phone', other: 'Other',
};

export const PAY_METHODS = ['cash', 'check', 'cardElsewhere', 'transfer', 'other'] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
export const PAY_LABELS: Readonly<Record<PayMethod, string>> = {
  cash: 'Cash', check: 'Check', cardElsewhere: 'Card elsewhere', transfer: 'Transfer', other: 'Other',
};

export const PAY_KINDS = ['deposit', 'payment'] as const;
export type PayKind = (typeof PAY_KINDS)[number];
export const PAY_KIND_LABELS: Readonly<Record<PayKind, string>> = { deposit: 'Deposit', payment: 'Payment' };

export interface Customer {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly email: string;
  readonly address: string;
}

export interface PriceItem {
  readonly id: string;
  readonly name: string;
  readonly kind: LineKind;
  readonly unit: string;
  /** Null for a starter name that has no price yet. */
  readonly priceMinor: number | null;
}

export interface Line {
  readonly id: string;
  readonly kind: LineKind;
  readonly description: string;
  readonly qtyHundredths: number;
  readonly unit: string;
  readonly unitPriceMinor: number;
}

export interface Acceptance {
  readonly name: string;
  readonly date: string;
  readonly method: AcceptMethod;
  readonly note: string;
}

export interface VoidRecord {
  readonly on: string;
  readonly reason: string;
}

export interface Quote {
  readonly id: string;
  readonly number: number;
  readonly customerId: string;
  readonly jobAddress: string;
  readonly title: string;
  readonly status: QuoteStatus;
  readonly lines: readonly Line[];
  readonly discountMinor: number;
  readonly taxBps: number;
  readonly notes: string;
  readonly createdOn: string;
  readonly sentOn: string | null;
  readonly declinedOn: string | null;
  readonly acceptance: Acceptance | null;
  readonly voided: VoidRecord | null;
  readonly invoiceId: string | null;
}

export interface Totals {
  readonly subtotalMinor: number;
  readonly discountMinor: number;
  readonly taxableMinor: number;
  readonly taxMinor: number;
  readonly totalMinor: number;
}

export interface Payment {
  readonly id: string;
  readonly quoteId: string;
  /** Null for a deposit recorded before the invoice exists. */
  readonly invoiceId: string | null;
  readonly kind: PayKind;
  readonly amountMinor: number;
  readonly date: string;
  readonly method: PayMethod;
  readonly note: string;
}

export interface Settings {
  readonly businessName: string;
  readonly phone: string;
  readonly address: string;
  readonly invoicePrefix: string;
  readonly terms: string;
  readonly currency: string;
  readonly setupDone: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  businessName: '', phone: '', address: '', invoicePrefix: 'INV', terms: '', currency: 'USD', setupDone: false,
};

/** Next document numbers. They only ever go up. */
export interface Counters {
  readonly nextQuote: number;
  readonly nextInvoice: number;
}

export const DEFAULT_COUNTERS: Counters = { nextQuote: 1, nextInvoice: 1 };

/** A deleted draft's number: kept so the gap in the sequence is explained and the number is never reused. */
export interface Tombstone {
  readonly number: number;
  readonly deletedOn: string;
}

/** Everything an invoice shows, frozen at the moment it was made. */
export interface InvoiceSnapshot {
  readonly businessName: string;
  readonly businessPhone: string;
  readonly businessAddress: string;
  readonly terms: string;
  readonly currency: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerEmail: string;
  readonly customerAddress: string;
  readonly quoteLabel: string;
  readonly jobAddress: string;
  readonly title: string;
  readonly notes: string;
  readonly lines: readonly Line[];
  readonly discountMinor: number;
  readonly taxBps: number;
  readonly acceptance: Acceptance;
  readonly totals: Totals;
}

export interface Invoice {
  readonly id: string;
  readonly number: number;
  /** Full number as issued, for example INV-0007. The prefix in Settings can change later; this never does. */
  readonly label: string;
  readonly quoteId: string;
  readonly createdOn: string;
  readonly snapshot: InvoiceSnapshot;
  readonly voided: VoidRecord | null;
}

export type InvoiceStatus = 'open' | 'partly' | 'paid' | 'void';
export const INVOICE_STATUS_LABELS: Readonly<Record<InvoiceStatus, string>> = {
  open: 'Open', partly: 'Part paid', paid: 'Paid', void: 'Void',
};

export type JobStatus = 'draft' | 'sent' | 'accepted' | 'declined' | 'invoiced' | 'partly' | 'paid' | 'void';
export const JOB_STATUS_LABELS: Readonly<Record<JobStatus, string>> = {
  draft: 'Draft', sent: 'Sent', accepted: 'Accepted', declined: 'Declined', invoiced: 'Invoiced', partly: 'Part paid', paid: 'Paid', void: 'Void',
};

export const MAX_LINES = 60;
export const MAX_TEXT = 200;
export const MAX_NOTE = 1000;
