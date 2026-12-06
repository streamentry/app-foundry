/**
 * Prices from the painter's own rates. Every line is rounded half-up once, from exact integers:
 * area (hundredths) x coats x rate (minor units) / 100. Nothing here knows a default rate or coverage.
 */
import { mulDivRoundHalfUp, taxMinor } from './money.ts';
import { roomFigures } from './measure.ts';
import type { Quote, Room } from './types.ts';

export interface RoomPricing {
  readonly walls: number;
  readonly ceiling: number;
  readonly trim: number;
  readonly doors: number;
  readonly windows: number;
  /** Labor-hours mode: round(minutes x hourly rate / 60). Zero in area mode. */
  readonly labor: number;
  /** The room's price: labor in hours mode, otherwise the five surface lines. */
  readonly total: number;
}

type PricingInput = Pick<Quote, 'rates' | 'laborMode' | 'hourlyRateMinor'>;

export function roomPricing(room: Room, quote: PricingInput): RoomPricing {
  const f = roomFigures(room);
  const { surfaces: s } = room;
  const { rates } = quote;
  const walls = s.walls.on ? mulDivRoundHalfUp(f.netWallsH * s.walls.coats, rates.wallsMinor, 100) : 0;
  const ceiling = s.ceiling.on ? mulDivRoundHalfUp(f.ceilingH * s.ceiling.coats, rates.ceilingMinor, 100) : 0;
  const trim = s.trim.on ? mulDivRoundHalfUp(f.trimLengthH * s.trim.coats, rates.trimMinor, 100) : 0;
  const doors = s.doors.on ? room.doorCount * s.doors.coats * rates.doorMinor : 0;
  const windows = s.windows.on ? room.windowCount * s.windows.coats * rates.windowMinor : 0;
  const labor = quote.laborMode ? mulDivRoundHalfUp(room.laborMinutes, quote.hourlyRateMinor, 60) : 0;
  const total = quote.laborMode ? labor : walls + ceiling + trim + doors + windows;
  return { walls, ceiling, trim, doors, windows, labor, total };
}

export interface RoomShares {
  /** Basis points of the room's price, each rounded half-up. They are for the bar only. */
  readonly wallsBps: number;
  readonly ceilingBps: number;
  readonly otherBps: number;
}

/** Walls, ceiling and everything else as shares of the room price. Null in labor mode or at a zero price. */
export function roomShares(room: Room, quote: PricingInput): RoomShares | null {
  if (quote.laborMode) return null;
  const p = roomPricing(room, quote);
  if (p.total === 0) return null;
  const wallsBps = mulDivRoundHalfUp(p.walls, 10_000, p.total);
  const ceilingBps = mulDivRoundHalfUp(p.ceiling, 10_000, p.total);
  return { wallsBps, ceilingBps, otherBps: Math.max(0, 10_000 - wallsBps - ceilingBps) };
}

export interface PaintPricing {
  /** Total coat-area of every room, hundredths of a square unit. */
  readonly coatAreaH: number;
  /** ceil(coat-area / coverage). Zero when coverage is not set. */
  readonly containers: number;
  readonly costMinor: number;
  readonly markupMinor: number;
  readonly totalMinor: number;
}

export function paintPricing(quote: Pick<Quote, 'rooms' | 'paint'>): PaintPricing {
  const coatAreaH = quote.rooms.reduce((sum, r) => sum + roomFigures(r).coatAreaH, 0);
  const { coverageHundredths, containerPriceMinor, markupBps } = quote.paint;
  if (coverageHundredths <= 0) return { coatAreaH, containers: 0, costMinor: 0, markupMinor: 0, totalMinor: 0 };
  const containers = Math.floor((coatAreaH + coverageHundredths - 1) / coverageHundredths);
  const costMinor = containers * containerPriceMinor;
  const markupMinor = mulDivRoundHalfUp(costMinor, markupBps, 10_000);
  return { coatAreaH, containers, costMinor, markupMinor, totalMinor: costMinor + markupMinor };
}

export interface QuoteTotals {
  readonly roomsMinor: number;
  readonly materialsMinor: number;
  /** Rooms plus materials. */
  readonly subtotalMinor: number;
  /** The discount actually applied: never more than the subtotal. */
  readonly discountMinor: number;
  readonly taxableMinor: number;
  readonly taxMinor: number;
  readonly totalMinor: number;
}

export function quoteTotals(quote: Quote): QuoteTotals {
  const roomsMinor = quote.rooms.reduce((sum, r) => sum + roomPricing(r, quote).total, 0);
  const materialsMinor = paintPricing(quote).totalMinor;
  const subtotalMinor = roomsMinor + materialsMinor;
  const discountMinor = Math.min(quote.discountMinor, subtotalMinor);
  const taxableMinor = subtotalMinor - discountMinor;
  const tax = taxMinor(taxableMinor, quote.taxBps);
  return { roomsMinor, materialsMinor, subtotalMinor, discountMinor, taxableMinor, taxMinor: tax, totalMinor: taxableMinor + tax };
}

/** Total paintable area of the quote, hundredths of a square unit. */
export const quotePaintableH = (quote: Pick<Quote, 'rooms'>): number =>
  quote.rooms.reduce((sum, r) => sum + roomFigures(r).paintableH, 0);
