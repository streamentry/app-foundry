/** Turns typed form text into validated domain input. Pure, so it is tested in Node. */
import type { DecimalSep } from './decimalInput.ts';
import { formatMinorForEdit, formatQuantity, formatRatePercent, lineTotalMinor, parseMoney, parseQuantity, parseRatePercent } from './money.ts';
import { lineFormula } from './totals.ts';
import type { Category, Line, Selection } from './types.ts';
import type { NewBid } from './workflow.ts';

export interface LineFields {
  readonly id: string;
  readonly description: string;
  readonly category: Category;
  readonly qty: string;
  readonly unit: string;
  readonly cost: string;
  readonly isAllowance: boolean;
  /** Allowance amount text. Blank while the toggle is on means "use the line total". */
  readonly allowance: string;
}

/** Parses the typed text of one line. `keep` carries over an existing selection. */
export function parseLineFields(f: LineFields, keep: Selection | null, sep: DecimalSep = '.'): Line {
  const cost = parseMoney(f.cost, sep);
  if (cost === null) throw new RangeError('Enter a unit cost');
  const qtyHundredths = parseQuantity(f.qty, sep);
  let allowanceMinor: number | null = null;
  if (f.isAllowance) {
    const typed = parseMoney(f.allowance, sep);
    allowanceMinor = typed ?? lineTotalMinor(qtyHundredths, cost);
  }
  return {
    id: f.id, description: f.description, category: f.category, qtyHundredths, unit: f.unit, unitCostMinor: cost,
    allowanceMinor, selection: allowanceMinor === null ? null : keep,
  };
}

/** The line total while typing, or null until quantity and cost are valid. */
export function previewLine(f: LineFields, sep: DecimalSep = '.'): number | null {
  try {
    const cost = parseMoney(f.cost, sep);
    return cost === null ? null : lineTotalMinor(parseQuantity(f.qty, sep), cost);
  } catch {
    return null;
  }
}

/** The line formula while typing ("1.5 \u00D7 3.33 = 5.00 ..."), or null until quantity and cost are valid. */
export function previewLineFormula(f: LineFields, sep: DecimalSep = '.'): string | null {
  try {
    const cost = parseMoney(f.cost, sep);
    if (cost === null) return null;
    return lineFormula({
      id: f.id, description: f.description, category: f.category, qtyHundredths: parseQuantity(f.qty, sep), unit: f.unit,
      unitCostMinor: cost, allowanceMinor: null, selection: null,
    });
  } catch {
    return null;
  }
}

export function lineToFields(line: Line, sep: DecimalSep = '.'): LineFields {
  return {
    id: line.id, description: line.description, category: line.category, qty: formatQuantity(line.qtyHundredths, sep), unit: line.unit,
    cost: formatMinorForEdit(line.unitCostMinor, sep), isAllowance: line.allowanceMinor !== null,
    allowance: line.allowanceMinor === null ? '' : formatMinorForEdit(line.allowanceMinor, sep),
  };
}

export interface BidFields {
  readonly title: string;
  readonly client: string;
  readonly address: string;
  readonly currency: string;
  readonly markup: string;
  readonly contingency: string;
  readonly useTax: boolean;
  readonly tax: string;
  readonly notes: string;
}

export function parseBidFields(f: BidFields, id: string, sep: DecimalSep = '.'): NewBid {
  return {
    id, title: f.title, client: f.client, address: f.address, currency: f.currency.trim().toUpperCase(),
    markupBps: parseRatePercent(f.markup, sep), contingencyBps: parseRatePercent(f.contingency, sep),
    taxBps: f.useTax ? parseRatePercent(f.tax, sep) : 0, notes: f.notes,
  };
}

export const rateToText = (bps: number, sep: DecimalSep = '.'): string => (bps ? formatRatePercent(bps, sep) : '');

/** Parses the selection text. The actual price is required. */
export function parseSelectionFields(item: string, actual: string, selectedOn: string, sep: DecimalSep = '.'): Selection {
  const actualMinor = parseMoney(actual, sep);
  if (actualMinor === null) throw new RangeError('Enter the actual price');
  return { item, actualMinor, selectedOn };
}
