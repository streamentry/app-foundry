/** Turns the text a person typed into validated records. Pure, so it is tested in Node. */
import type { DecimalSep } from './decimalInput.ts';
import { roomFigures, type RoomFigures } from './measure.ts';
import {
  formatMinorForEdit, formatQuantity, formatRatePercent, parseMoney, parseQuantity, parseRatePercent,
} from './money.ts';
import { formatMinutes, parseCount, parseDimension, parseHundredths, parseMinutes } from './numbers.ts';
import {
  MAX_AREA_H, SURFACES, type Opening, type Paint, type Quote, type Rates, type Room, type Settings, type SurfaceSettings, type UnitSystem,
} from './types.ts';
import { makeOpening, makePaint, makeRates, makeRoom } from './validate.ts';

export interface OpeningFields {
  readonly key: string;
  readonly label: string;
  readonly count: string;
  readonly area: string;
}

export interface RoomFields {
  readonly key: string;
  readonly name: string;
  readonly length: string;
  readonly width: string;
  readonly height: string;
  readonly surfaces: SurfaceSettings;
  readonly usePerimeter: boolean;
  readonly trimLength: string;
  readonly doors: string;
  readonly windows: string;
  readonly openings: readonly OpeningFields[];
  readonly labor: string;
}

export function emptyRoomFields(key: string, name: string, defaultCoats: number): RoomFields {
  const on = (v: boolean) => ({ on: v, coats: defaultCoats });
  return {
    key, name, length: '', width: '', height: '', usePerimeter: true, trimLength: '', doors: '', windows: '', openings: [], labor: '',
    surfaces: { walls: on(true), ceiling: on(true), trim: on(false), doors: on(false), windows: on(false) },
  };
}

export function roomToFields(room: Room, sep: DecimalSep): RoomFields {
  const num = (h: number) => formatQuantity(h, sep);
  return {
    key: room.id, name: room.name, length: num(room.lengthH), width: num(room.widthH), height: num(room.heightH),
    surfaces: room.surfaces, usePerimeter: room.trimLengthH === null, trimLength: room.trimLengthH === null ? '' : num(room.trimLengthH),
    doors: room.doorCount ? String(room.doorCount) : '', windows: room.windowCount ? String(room.windowCount) : '',
    openings: room.openings.map((o) => ({ key: o.id, label: o.label, count: String(o.count), area: num(o.areaHundredths) })),
    labor: room.laborMinutes ? formatMinutes(room.laborMinutes) : '',
  };
}

/** True when any field differs from the starting fields (opening order and content included). */
export function roomFieldsChanged(initial: RoomFields, current: RoomFields): boolean {
  const same = (a: string, b: string): boolean => a.trim() === b.trim();
  const surfacesChanged = SURFACES.some((s) => initial.surfaces[s].on !== current.surfaces[s].on
    || initial.surfaces[s].coats !== current.surfaces[s].coats);
  const openingsChanged = initial.openings.length !== current.openings.length || initial.openings.some((o, i) => {
    const c = current.openings[i];
    return !c || !same(o.label, c.label) || !same(o.count, c.count) || !same(o.area, c.area);
  });
  return !same(initial.name, current.name) || !same(initial.length, current.length) || !same(initial.width, current.width)
    || !same(initial.height, current.height) || initial.usePerimeter !== current.usePerimeter || !same(initial.trimLength, current.trimLength)
    || !same(initial.doors, current.doors) || !same(initial.windows, current.windows) || !same(initial.labor, current.labor)
    || surfacesChanged || openingsChanged;
}

const blankOpening = (o: OpeningFields): boolean => !o.label.trim() && !o.count.trim() && !o.area.trim();

function parseOpening(o: OpeningFields, position: number, sep: DecimalSep): Opening {
  try {
    const count = parseCount(o.count, 'Count');
    if (count < 1) throw new RangeError('Count: enter a whole number of 1 or more');
    return makeOpening({ id: o.key, label: o.label, count, areaHundredths: parseHundredths(o.area, 'Area each', MAX_AREA_H, sep) });
  } catch (e: unknown) {
    throw new RangeError(`Opening ${position}: ${e instanceof Error ? e.message : 'not valid'}`);
  }
}

export function parseRoomFields(f: RoomFields, sep: DecimalSep = '.'): Room {
  const trim = f.usePerimeter ? null : parseHundredths(f.trimLength, 'Trim length', 4_000_000, sep);
  return makeRoom({
    id: f.key, name: f.name,
    lengthH: parseDimension(f.length, 'Length', sep), widthH: parseDimension(f.width, 'Width', sep), heightH: parseDimension(f.height, 'Height', sep),
    surfaces: f.surfaces, trimLengthH: trim, doorCount: parseCount(f.doors, 'Doors'), windowCount: parseCount(f.windows, 'Windows'),
    openings: f.openings.flatMap((o, i) => (blankOpening(o) ? [] : [parseOpening(o, i + 1, sep)])),
    laborMinutes: parseMinutes(f.labor, sep),
  });
}

/** Live figures while typing, or null until the three dimensions are valid. */
export function previewRoom(f: RoomFields, sep: DecimalSep = '.'): RoomFigures | null {
  try {
    const lengthH = parseDimension(f.length, 'Length', sep);
    const widthH = parseDimension(f.width, 'Width', sep);
    const heightH = parseDimension(f.height, 'Height', sep);
    const openings = f.openings.flatMap((o, i) => (blankOpening(o) ? [] : [parseOpening(o, i + 1, sep)]));
    const trimLengthH = f.usePerimeter || !f.trimLength.trim() ? null : parseHundredths(f.trimLength, 'Trim length', 4_000_000, sep);
    return roomFigures({
      id: f.key, name: f.name || 'Room', lengthH, widthH, heightH, surfaces: f.surfaces, trimLengthH, doorCount: 0, windowCount: 0, openings, laborMinutes: 0,
    });
  } catch {
    return null;
  }
}

export interface QuoteFields {
  readonly customerName: string;
  readonly phone: string;
  readonly address: string;
  readonly currency: string;
  readonly unit: UnitSystem;
  readonly discount: string;
  /** Percent text such as "8.25". Empty means no tax. */
  readonly taxPercent: string;
}

export const quoteToFields = (q: Quote, sep: DecimalSep): QuoteFields => ({
  customerName: q.customerName, phone: q.phone, address: q.address, currency: q.currency, unit: q.unit,
  discount: q.discountMinor ? formatMinorForEdit(q.discountMinor, sep) : '', taxPercent: q.taxBps ? formatRatePercent(q.taxBps, sep) : '',
});

export type QuoteHeader = Pick<Quote, 'customerName' | 'phone' | 'address' | 'currency' | 'unit' | 'discountMinor' | 'taxBps'>;

export const parseQuoteFields = (f: QuoteFields, sep: DecimalSep = '.'): QuoteHeader => ({
  customerName: f.customerName, phone: f.phone, address: f.address, currency: f.currency.trim().toUpperCase(), unit: f.unit,
  discountMinor: parseMoney(f.discount, sep) ?? 0, taxBps: parseRatePercent(f.taxPercent, sep),
});

export interface RatesFields {
  readonly laborMode: boolean;
  readonly hourly: string;
  readonly walls: string;
  readonly ceiling: string;
  readonly trim: string;
  readonly door: string;
  readonly window: string;
  readonly coverage: string;
  readonly containerPrice: string;
  readonly markup: string;
}

type RatesSource = Pick<Quote, 'rates' | 'paint' | 'laborMode' | 'hourlyRateMinor'>;

export function ratesToFields(src: RatesSource, sep: DecimalSep): RatesFields {
  const money = (minor: number) => (minor ? formatMinorForEdit(minor, sep) : '');
  const { rates, paint } = src;
  return {
    laborMode: src.laborMode, hourly: money(src.hourlyRateMinor), walls: money(rates.wallsMinor), ceiling: money(rates.ceilingMinor),
    trim: money(rates.trimMinor), door: money(rates.doorMinor), window: money(rates.windowMinor),
    coverage: paint.coverageHundredths ? formatQuantity(paint.coverageHundredths, sep) : '', containerPrice: money(paint.containerPriceMinor),
    markup: paint.markupBps ? formatRatePercent(paint.markupBps, sep) : '',
  };
}

export const settingsToRatesFields = (s: Settings, sep: DecimalSep): RatesFields =>
  ratesToFields({ rates: s.rates, paint: s.paint, laborMode: false, hourlyRateMinor: s.hourlyRateMinor }, sep);

export function parseRatesFields(f: RatesFields, sep: DecimalSep = '.'): { rates: Rates; paint: Paint; laborMode: boolean; hourlyRateMinor: number } {
  const money = (text: string) => parseMoney(text, sep) ?? 0;
  const coverage = f.coverage.trim() ? parseQuantity(f.coverage, sep) : 0;
  const paint = makePaint({ coverageHundredths: coverage, containerPriceMinor: money(f.containerPrice), markupBps: parseRatePercent(f.markup, sep) });
  if (coverage > 0 && paint.containerPriceMinor === 0) throw new RangeError('Enter the price of one container, or clear the coverage');
  const hourlyRateMinor = money(f.hourly);
  if (f.laborMode && hourlyRateMinor === 0) throw new RangeError('Enter an hourly rate for labor-hours pricing');
  return {
    rates: makeRates({ wallsMinor: money(f.walls), ceilingMinor: money(f.ceiling), trimMinor: money(f.trim), doorMinor: money(f.door), windowMinor: money(f.window) }),
    paint, laborMode: f.laborMode, hourlyRateMinor,
  };
}
