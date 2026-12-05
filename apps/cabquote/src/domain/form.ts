import { assertDateKey } from './dates.ts';
import type { DecimalSep } from './decimalInput.ts';
import { parseMoney, parseQuantity, parseRatePercent } from './money.ts';
import type { Acceptance, AcceptMethod, Customer, Line, LineKind, PayKind, PayMethod, Payment, PriceItem, Settings } from './types.ts';
import { makeAcceptance, makeCustomer, makeLine, makePayment, makePriceItem, makeSettings } from './validate.ts';

/** Converts the text a person typed into validated records. Every function throws a RangeError with a plain message. */

function requireMoney(text: string, sep: DecimalSep, what: string): number {
  const minor = parseMoney(text, sep);
  if (minor === null) throw new RangeError(`Enter ${what}`);
  return minor;
}

export interface LineForm { readonly kind: LineKind; readonly description: string; readonly qty: string; readonly unit: string; readonly price: string }

export function parseLineForm(form: LineForm, id: string, sep: DecimalSep): Line {
  return makeLine({
    id, kind: form.kind, description: form.description, qtyHundredths: parseQuantity(form.qty, sep), unit: form.unit,
    unitPriceMinor: requireMoney(form.price, sep, 'a unit price (0 is allowed)'),
  });
}

export interface ItemForm { readonly name: string; readonly kind: LineKind; readonly unit: string; readonly price: string }

export function parseItemForm(form: ItemForm, id: string, sep: DecimalSep): PriceItem {
  return makePriceItem({ id, name: form.name, kind: form.kind, unit: form.unit, priceMinor: parseMoney(form.price, sep) });
}

/** The five editable starter names. They carry no prices. */
export const STARTER_ITEMS: readonly { readonly name: string; readonly kind: LineKind; readonly unit: string }[] = [
  { name: 'Service call', kind: 'fee', unit: 'ea' },
  { name: 'Hourly labor', kind: 'labor', unit: 'hr' },
  { name: 'Material', kind: 'parts', unit: 'ea' },
  { name: 'Disposal', kind: 'fee', unit: 'ea' },
  { name: 'Trip fee', kind: 'fee', unit: 'ea' },
];

export interface CustomerForm { readonly name: string; readonly phone: string; readonly email: string; readonly address: string }

export function parseCustomerForm(form: CustomerForm, id: string): Customer {
  return makeCustomer({ id, ...form });
}

export interface AcceptForm { readonly name: string; readonly date: string | null; readonly method: AcceptMethod; readonly note: string }

export function parseAcceptForm(form: AcceptForm): Acceptance {
  if (!form.date) throw new RangeError('Choose the date the customer accepted');
  return makeAcceptance({ name: form.name, date: assertDateKey(form.date), method: form.method, note: form.note });
}

export interface PaymentForm { readonly amount: string; readonly date: string | null; readonly method: PayMethod; readonly note: string }

export function parsePaymentForm(
  form: PaymentForm, base: { readonly id: string; readonly quoteId: string; readonly invoiceId: string | null; readonly kind: PayKind }, sep: DecimalSep,
): Payment {
  if (!form.date) throw new RangeError('Choose the date of the record');
  return makePayment({
    ...base, amountMinor: requireMoney(form.amount, sep, 'an amount'), date: assertDateKey(form.date), method: form.method, note: form.note,
  });
}

export interface DetailsForm { readonly discount: string; readonly taxOn: boolean; readonly taxRate: string }

/** Discount in cents (empty is none) and a tax rate in basis points that is only used when the switch is on. */
export function parseDetailsForm(form: DetailsForm, sep: DecimalSep): { readonly discountMinor: number; readonly taxBps: number } {
  const taxBps = form.taxOn ? parseRatePercent(form.taxRate, sep) : 0;
  if (form.taxOn && taxBps === 0) throw new RangeError('Enter a tax rate above 0, or switch tax off');
  return { discountMinor: parseMoney(form.discount, sep) ?? 0, taxBps };
}

export interface SettingsForm {
  readonly businessName: string; readonly phone: string; readonly address: string; readonly invoicePrefix: string;
  readonly terms: string; readonly currency: string;
}

export function parseSettingsForm(form: SettingsForm, setupDone: boolean): Settings {
  return makeSettings({ ...form, setupDone });
}
