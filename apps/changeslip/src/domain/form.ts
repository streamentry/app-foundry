/** Turns the text a person typed into the form into validated change order input. Pure, so it is tested in Node. */
import { lineTotalMinor, parseMoney, parseQuantity, parseRatePercent } from './money.ts';
import type { DecimalSep } from './decimalInput.ts';
import { totalsOf, type Totals } from './ledger.ts';
import type { LineItem, Reason } from './types.ts';
import type { NewChangeOrder } from './workflow.ts';

export interface LineFields {
  /** Becomes the line item's id. */
  readonly key: string;
  readonly description: string;
  readonly qty: string;
  readonly unit: string;
  readonly price: string;
}

export interface ChangeOrderFields {
  readonly title: string;
  readonly description: string;
  readonly reason: Reason;
  readonly isCredit: boolean;
  readonly timeDays: string;
  /** Percent text such as "8.25". */
  readonly taxPercent: string;
  readonly lines: readonly LineFields[];
}

const isBlank = (l: LineFields): boolean => !l.description.trim() && !l.qty.trim() && !l.price.trim() && !l.unit.trim();

function parseDays(text: string): number {
  const raw = text.trim();
  if (!raw) return 0;
  if (!/^\d{1,4}$/.test(raw)) throw new RangeError('Time impact is a whole number of days, such as 0 or 3');
  return Number(raw);
}

export function parseLine(l: LineFields, position: number, decimalSep: DecimalSep = '.'): LineItem {
  try {
    const price = parseMoney(l.price, decimalSep);
    if (price === null) throw new RangeError('Enter a unit price');
    return { id: l.key, description: l.description, qtyHundredths: parseQuantity(l.qty, decimalSep), unit: l.unit, unitPriceMinor: price };
  } catch (e: unknown) {
    throw new RangeError(`Line ${position}: ${e instanceof Error ? e.message : 'not valid'}`);
  }
}

/** Blank lines are skipped; every other line must be complete and valid. */
export function parseChangeOrderFields(f: ChangeOrderFields, decimalSep: DecimalSep = '.'): Omit<NewChangeOrder, 'id'> {
  const lines = f.lines.flatMap((l, i) => (isBlank(l) ? [] : [parseLine(l, i + 1, decimalSep)]));
  return {
    title: f.title, description: f.description, reason: f.reason, isCredit: f.isCredit,
    timeImpactDays: parseDays(f.timeDays), taxBps: parseRatePercent(f.taxPercent, decimalSep), lines,
  };
}

/** The line total while typing, or null until the line is complete. */
export function previewLineTotal(l: LineFields, decimalSep: DecimalSep = '.'): number | null {
  try {
    const price = parseMoney(l.price, decimalSep);
    return price === null ? null : lineTotalMinor(parseQuantity(l.qty, decimalSep), price);
  } catch {
    return null;
  }
}

/** Live totals while typing, or null while any line or the tax rate is not valid. */
export function previewTotals(f: ChangeOrderFields, decimalSep: DecimalSep = '.'): Totals | null {
  try {
    const lines = f.lines.flatMap((l, i) => (isBlank(l) ? [] : [parseLine(l, i + 1, decimalSep)]));
    if (lines.length === 0) return null;
    return totalsOf({ lines, taxBps: parseRatePercent(f.taxPercent, decimalSep), isCredit: f.isCredit });
  } catch {
    return null;
  }
}
