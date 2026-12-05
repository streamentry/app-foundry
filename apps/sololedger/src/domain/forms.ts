import type { DecimalSep } from './decimalInput.ts';
import { parseMoney, parseRatePercent } from './money.ts';
import { cleanId } from './text.ts';
import { makeCategory, makeEntry, makeRate, makeSettings } from './validate.ts';
import { MAX_CATEGORIES, MAX_RATES, type Category, type Entry, type EntryKind, type Settings, type TaxMode, type TaxRate } from './types.ts';

/** The keypad allows "5." while typing; money parsing needs the digits only. */
export const trimTrailingPoint = (text: string): string => (text.endsWith('.') ? text.slice(0, -1) : text);

export interface EntryFormInput {
  /** Canonical keypad text ("." decimal). */
  readonly amountText: string;
  readonly date: string | null;
  readonly kind: EntryKind;
  readonly description: string;
  readonly categoryId: string | null;
  readonly taxBps: number;
  readonly taxMode: TaxMode;
  readonly method: string;
  readonly note: string;
}

export interface EntryBase {
  readonly id: string;
  readonly number: number;
  readonly adjustsId: string | null;
}

/** Turns form text into a validated active entry. The category must be one of the owner's categories. */
export function parseEntryForm(input: EntryFormInput, base: EntryBase, categories: readonly Category[]): Entry {
  const amountMinor = parseMoney(trimTrailingPoint(input.amountText), '.');
  if (amountMinor === null) throw new RangeError('Enter an amount');
  if (amountMinor === 0) throw new RangeError('The amount must be more than zero');
  if (!input.date) throw new RangeError('Choose a date');
  if (!input.categoryId || !categories.some((c) => c.id === input.categoryId)) throw new RangeError('Choose a category');
  return makeEntry({
    id: base.id, number: base.number, date: input.date, kind: input.kind, description: input.description, categoryId: cleanId(input.categoryId),
    amountMinor, taxBps: input.taxBps, taxMode: input.taxMode, method: input.method, note: input.note,
    status: 'active', voided: null, adjustsId: base.adjustsId,
  });
}

const sameName = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A rate typed as a name and a percent. The percent may be 0. Names are unique ignoring case. */
export function parseRateForm(input: { readonly name: string; readonly percent: string }, id: string, sep: DecimalSep, existing: readonly TaxRate[]): TaxRate {
  const rate = makeRate({ id, name: input.name, bps: parseRatePercent(input.percent, sep) });
  if (existing.some((r) => r.id !== id && sameName(r.name, rate.name))) throw new RangeError('You already have a rate with that name');
  if (!existing.some((r) => r.id === id) && existing.length >= MAX_RATES) throw new RangeError(`You can keep up to ${MAX_RATES} rates`);
  return rate;
}

export function parseCategoryForm(name: string, id: string, existing: readonly Category[]): Category {
  const category = makeCategory({ id, name });
  if (existing.some((c) => c.id !== id && sameName(c.name, category.name))) throw new RangeError('You already have a category with that name');
  if (!existing.some((c) => c.id === id) && existing.length >= MAX_CATEGORIES) throw new RangeError(`You can keep up to ${MAX_CATEGORIES} categories`);
  return category;
}

export function parseSettingsForm(input: Settings, setupDone: boolean): Settings {
  return makeSettings({ ...input, setupDone });
}
