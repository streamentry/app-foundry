/** Turns the text a person typed into validated records. Pure, so it is tested in Node without a device. */
import type { DecimalSep } from './decimalInput.ts';
import type { InspectionFields } from './inspection.ts';
import { lineTotalMinor } from './lines.ts';
import { parseMarkupPercent, parseMinutes, parseMoney, parseQuantity, parseRatePercent } from './money.ts';
import type { EstimateLine, LineKind } from './types.ts';
import { makeLine } from './validate.ts';

export interface LineFields {
  readonly id: string;
  readonly inspectionId: string;
  readonly itemId: string | null;
  readonly position: number;
  readonly description: string;
  readonly kind: LineKind;
  /** Labor: "1:30". */
  readonly hours: string;
  /** Labor: shop rate per hour. */
  readonly rate: string;
  /** Part: quantity. */
  readonly qty: string;
  /** Part: unit cost. Fee and sublet: the amount. */
  readonly amount: string;
  /** Part: markup percent. */
  readonly markup: string;
}

function money(text: string, sep: DecimalSep, label: string): number {
  const v = parseMoney(text, sep);
  if (v === null) throw new RangeError(`Enter ${label}`);
  return v;
}

/** A new pending line, or an edit that keeps the line's identity. Irrelevant fields for the kind are stored as zero. */
export function parseLineFields(f: LineFields, sep: DecimalSep = '.'): EstimateLine {
  const base = {
    id: f.id, inspectionId: f.inspectionId, itemId: f.itemId, position: f.position, description: f.description, kind: f.kind,
    minutes: 0, rateMinor: 0, qtyHundredths: 0, unitMinor: 0, markupBps: 0, decision: 'pending', record: null,
  } as const satisfies EstimateLine;
  switch (f.kind) {
    case 'labor':
      return makeLine({ ...base, minutes: parseMinutes(f.hours), rateMinor: money(f.rate, sep, 'a labor rate') });
    case 'part':
      return makeLine({
        ...base, qtyHundredths: parseQuantity(f.qty, sep), unitMinor: money(f.amount, sep, 'a unit cost'), markupBps: parseMarkupPercent(f.markup, sep),
      });
    case 'fee':
    case 'sublet':
      return makeLine({ ...base, qtyHundredths: 100, unitMinor: money(f.amount, sep, 'an amount') });
  }
}

/** Live preview for the form: the line total, or null while the text is not valid yet. */
export function previewLineTotal(f: LineFields, sep: DecimalSep = '.'): number | null {
  try {
    return lineTotalMinor(parseLineFields({ ...f, description: f.description.trim() || 'Line' }, sep));
  } catch {
    return null;
  }
}

export interface VehicleFields {
  readonly customerName: string;
  readonly phone: string;
  readonly year: string;
  readonly make: string;
  readonly model: string;
  readonly plate: string;
  readonly vin: string;
  readonly odometer: string;
  readonly notes: string;
  readonly inspectedOn: string;
  /** Percent text such as "8.25". Empty means no tax. */
  readonly taxPercent: string;
}

function wholeNumber(text: string, label: string, digits: number): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!new RegExp(`^\\d{1,${digits}}$`).test(raw)) throw new RangeError(`${label} must be a whole number`);
  return Number(raw);
}

export function parseVehicleFields(f: VehicleFields, sep: DecimalSep = '.'): InspectionFields {
  return {
    customerName: f.customerName, phone: f.phone, year: wholeNumber(f.year, 'Year', 4), make: f.make, model: f.model,
    plate: f.plate, vin: f.vin, odometer: wholeNumber(f.odometer, 'Odometer', 7), notes: f.notes,
    inspectedOn: f.inspectedOn, taxBps: parseRatePercent(f.taxPercent, sep),
  };
}
