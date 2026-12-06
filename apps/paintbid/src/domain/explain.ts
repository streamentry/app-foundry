/** The formula behind every figure, with the typed numbers substituted, so the painter can audit it. */
import type { DecimalSep } from './decimalInput.ts';
import { roomFigures } from './measure.ts';
import { formatCurrency, formatQuantity, formatRatePercent } from './money.ts';
import { formatMinutes } from './numbers.ts';
import { paintPricing, quoteTotals, roomPricing } from './pricing.ts';
import { UNIT_LABELS, type Quote, type Room, type UnitSystem } from './types.ts';

export interface Explained {
  readonly label: string;
  readonly value: string;
  readonly formula: string;
}

/** 31000 hundredths of ft squared gives "310 ft²". */
export const areaText = (h: number, unit: UnitSystem, sep: DecimalSep = '.'): string => `${formatQuantity(h, sep)} ${UNIT_LABELS[unit].area}`;
export const lengthText = (h: number, unit: UnitSystem, sep: DecimalSep = '.'): string => `${formatQuantity(h, sep)} ${UNIT_LABELS[unit].length}`;

const n = (h: number, sep: DecimalSep): string => formatQuantity(h, sep);

function surfaceLines(room: Room, quote: Quote, sep: DecimalSep): Explained[] {
  const f = roomFigures(room);
  const p = roomPricing(room, quote);
  const { surfaces: s } = room;
  const { rates, currency, unit } = quote;
  const m = (minor: number) => formatCurrency(minor, currency);
  const u = UNIT_LABELS[unit];
  const out: Explained[] = [];
  if (s.walls.on) {
    out.push({ label: 'Walls price', value: m(p.walls), formula: `${areaText(f.netWallsH, unit, sep)} x ${s.walls.coats} coats x ${m(rates.wallsMinor)} per ${u.area}, rounded half-up once` });
  }
  if (s.ceiling.on) {
    out.push({ label: 'Ceiling price', value: m(p.ceiling), formula: `${areaText(f.ceilingH, unit, sep)} x ${s.ceiling.coats} coats x ${m(rates.ceilingMinor)} per ${u.area}, rounded half-up once` });
  }
  if (s.trim.on) {
    out.push({ label: 'Trim price', value: m(p.trim), formula: `${lengthText(f.trimLengthH, unit, sep)} x ${s.trim.coats} coats x ${m(rates.trimMinor)} per ${u.length}, rounded half-up once` });
  }
  if (s.doors.on) out.push({ label: 'Doors price', value: m(p.doors), formula: `${room.doorCount} doors x ${s.doors.coats} coats x ${m(rates.doorMinor)} each` });
  if (s.windows.on) out.push({ label: 'Windows price', value: m(p.windows), formula: `${room.windowCount} windows x ${s.windows.coats} coats x ${m(rates.windowMinor)} each` });
  return out;
}

export function explainRoom(room: Room, quote: Quote, sep: DecimalSep = '.'): readonly Explained[] {
  const f = roomFigures(room);
  const { unit, currency } = quote;
  const L = n(room.lengthH, sep);
  const W = n(room.widthH, sep);
  const H = n(room.heightH, sep);
  const lines: Explained[] = [
    { label: 'Gross wall area', value: areaText(f.grossWallsH, unit, sep), formula: `2 x (${L} + ${W}) x ${H}, rounded half-up once` },
    { label: 'Openings deducted', value: areaText(f.openingsH, unit, sep), formula: room.openings.length
      ? room.openings.map((o) => `${o.count} x ${n(o.areaHundredths, sep)}`).join(' + ') : 'No openings entered' },
    { label: 'Paintable wall area', value: areaText(f.netWallsH, unit, sep), formula: `${n(f.grossWallsH, sep)} - ${n(f.openingsH, sep)}, never below zero` },
    { label: 'Ceiling area', value: areaText(f.ceilingH, unit, sep), formula: `${L} x ${W}, rounded half-up once` },
  ];
  if (quote.laborMode) {
    const labor = roomPricing(room, quote).labor;
    lines.push({ label: 'Labor price', value: formatCurrency(labor, currency),
      formula: `${formatMinutes(room.laborMinutes)} hours x ${formatCurrency(quote.hourlyRateMinor, currency)} per hour, rounded half-up once` });
  } else {
    lines.push(...surfaceLines(room, quote, sep));
  }
  return lines;
}

export function explainTotals(quote: Quote, sep: DecimalSep = '.'): readonly Explained[] {
  const t = quoteTotals(quote);
  const paint = paintPricing(quote);
  const m = (minor: number) => formatCurrency(minor, quote.currency);
  const lines: Explained[] = [
    { label: 'Rooms', value: m(t.roomsMinor), formula: quote.rooms.length ? quote.rooms.map((r) => m(roomPricing(r, quote).total)).join(' + ') : 'No rooms yet' },
  ];
  if (quote.paint.coverageHundredths > 0) {
    lines.push({ label: 'Paint', value: `${paint.containers} containers`,
      formula: `round up(${n(paint.coatAreaH, sep)} coat-area / ${n(quote.paint.coverageHundredths, sep)} per container) = ${paint.containers}` });
    lines.push({ label: 'Materials', value: m(t.materialsMinor),
      formula: `${paint.containers} x ${m(quote.paint.containerPriceMinor)} = ${m(paint.costMinor)}, plus ${formatRatePercent(quote.paint.markupBps, sep)}% markup ${m(paint.markupMinor)}` });
  }
  lines.push({ label: 'Subtotal', value: m(t.subtotalMinor), formula: `${m(t.roomsMinor)} + ${m(t.materialsMinor)}` });
  lines.push({ label: 'Discount', value: m(t.discountMinor), formula: `Typed discount ${m(quote.discountMinor)}, never more than the subtotal` });
  lines.push({ label: 'Tax', value: m(t.taxMinor), formula: `${m(t.taxableMinor)} x ${formatRatePercent(quote.taxBps, sep)}%, rounded half-up once` });
  lines.push({ label: 'Total', value: m(t.totalMinor), formula: `${m(t.subtotalMinor)} - ${m(t.discountMinor)} + ${m(t.taxMinor)}` });
  return lines;
}
