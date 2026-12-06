import type { DecimalSep } from './decimalInput.ts';
import { parseMoney } from './money.ts';
import type { Category, PayMethod, PaymentRecord, Recipient, Repeat, Settings, Statement } from './types.ts';
import { makePayment, makeRecipient, makeSettings, makeStatement } from './validate.ts';

/** Turns typed form text into validated domain values. Throws a RangeError with a plain message the form shows inline. */

export function moneyField(text: string, label: string, sep: DecimalSep, required = true): number {
  let minor: number | null;
  try {
    minor = parseMoney(text, sep);
  } catch (e: unknown) {
    throw new RangeError(`${label}: ${e instanceof Error ? e.message : 'not an amount'}`);
  }
  if (minor === null) {
    if (required) throw new RangeError(`${label} is required`);
    return 0;
  }
  return minor;
}

export interface BillFormInput {
  readonly recipientId: string | null;
  readonly provider: string;
  readonly serviceDate: string | null;
  readonly receivedDate: string | null;
  readonly billed: string;
  readonly asked: string;
  readonly dueDate: string | null;
}

export interface BillFields {
  readonly recipientId: string | null;
  readonly provider: string;
  readonly serviceDate: string;
  readonly receivedDate: string;
  readonly billedMinor: number;
  readonly askedMinor: number;
  readonly dueDate: string | null;
}

export function parseBillForm(f: BillFormInput, sep: DecimalSep): BillFields {
  if (!f.provider.trim()) throw new RangeError('Provider is required');
  if (!f.serviceDate) throw new RangeError('Choose the service date');
  if (!f.receivedDate) throw new RangeError('Choose the date the bill arrived');
  const billedMinor = moneyField(f.billed, 'Billed amount', sep);
  const askedMinor = f.asked.trim() ? moneyField(f.asked, 'Bill asks for', sep) : billedMinor;
  return {
    recipientId: f.recipientId, provider: f.provider.trim(), serviceDate: f.serviceDate, receivedDate: f.receivedDate,
    billedMinor, askedMinor, dueDate: f.dueDate,
  };
}

export function parseStatementForm(f: { billed: string; allowed: string; planPaid: string; share: string }, sep: DecimalSep): Statement {
  return makeStatement({
    billedMinor: moneyField(f.billed, 'Billed', sep),
    allowedMinor: moneyField(f.allowed, 'Plan allowed', sep),
    planPaidMinor: moneyField(f.planPaid, 'Plan paid', sep),
    shareMinor: moneyField(f.share, 'Your share', sep),
  });
}

export function parsePaymentForm(f: { amount: string; date: string | null; method: PayMethod; note: string }, sep: DecimalSep): PaymentRecord {
  if (!f.date) throw new RangeError('Choose the payment date');
  return makePayment({ date: f.date, amountMinor: moneyField(f.amount, 'Amount', sep), method: f.method, note: f.note });
}

export interface ExpenseFields {
  readonly recipientId: string | null;
  readonly date: string;
  readonly category: Category;
  readonly amountMinor: number;
  readonly paidBy: string;
  readonly note: string;
}

export function parseExpenseForm(
  f: { recipientId: string | null; date: string | null; category: Category; amount: string; paidBy: string; note: string },
  sep: DecimalSep,
): ExpenseFields {
  if (!f.date) throw new RangeError('Choose the date');
  const amountMinor = moneyField(f.amount, 'Amount', sep);
  if (amountMinor <= 0) throw new RangeError('Amount must be more than zero');
  return { recipientId: f.recipientId, date: f.date, category: f.category, amountMinor, paidBy: f.paidBy.trim(), note: f.note.trim() };
}

export function parseTaskForm(f: { title: string; dueDate: string | null; repeat: Repeat }): { title: string; dueDate: string; repeat: Repeat } {
  if (!f.title.trim()) throw new RangeError('Title is required');
  if (!f.dueDate) throw new RangeError('Choose the due date');
  return { title: f.title.trim(), dueDate: f.dueDate, repeat: f.repeat };
}

export function parseRecipientForm(id: string, name: string): Recipient {
  return makeRecipient({ id, name });
}

export function parseSettingsForm(currency: string, setupDone: boolean): Settings {
  return makeSettings({ currency, setupDone });
}
