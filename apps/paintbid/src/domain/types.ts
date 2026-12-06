/**
 * PaintBid records: quotes made of rooms. PaintBid writes down what the painter enters and does arithmetic on it.
 * An acceptance is a record the painter types in (name, date, method, note); it is not an electronic signature.
 * Quote numbers are never reused. Lengths are integer hundredths of a foot or metre, areas integer hundredths of a
 * square unit, money integer minor units, rates integer basis points, labor integer minutes.
 */
import type { DateKey } from './dates.ts';

export const UNIT_SYSTEMS = ['ft', 'm'] as const;
export type UnitSystem = (typeof UNIT_SYSTEMS)[number];
export const UNIT_LABELS: Readonly<Record<UnitSystem, { readonly name: string; readonly length: string; readonly area: string }>> = {
  ft: { name: 'Feet', length: 'ft', area: 'ft²' },
  m: { name: 'Metres', length: 'm', area: 'm²' },
};

export const SURFACES = ['walls', 'ceiling', 'trim', 'doors', 'windows'] as const;
export type Surface = (typeof SURFACES)[number];
export const SURFACE_LABELS: Readonly<Record<Surface, string>> = {
  walls: 'Walls', ceiling: 'Ceiling', trim: 'Trim', doors: 'Doors', windows: 'Windows',
};

/** Starter room names. Names only: the painter edits them freely. */
export const ROOM_STARTERS = ['Living room', 'Bedroom', 'Kitchen', 'Bath', 'Hall', 'Exterior', 'Other'] as const;

export const METHODS = ['inPerson', 'text', 'email', 'phone', 'other'] as const;
export type AcceptMethod = (typeof METHODS)[number];
export const METHOD_LABELS: Readonly<Record<AcceptMethod, string>> = {
  inPerson: 'In person', text: 'Text message', email: 'Email', phone: 'Phone', other: 'Other',
};

export const STATUSES = ['draft', 'sent', 'accepted', 'declined', 'void'] as const;
export type Status = (typeof STATUSES)[number];
/** Status is always shown as a word with a symbol, never colour alone. */
export const STATUS_LABELS: Readonly<Record<Status, string>> = {
  draft: 'DRAFT', sent: 'SENT', accepted: 'ACCEPTED', declined: 'DECLINED', void: 'VOID',
};

export interface SurfaceSetting {
  readonly on: boolean;
  /** 1 to 4. */
  readonly coats: number;
}
export type SurfaceSettings = Readonly<Record<Surface, SurfaceSetting>>;

/** A door or window cut out of the wall area. `areaHundredths` is the area of one opening. */
export interface Opening {
  readonly id: string;
  readonly label: string;
  readonly count: number;
  readonly areaHundredths: number;
}

export interface Room {
  readonly id: string;
  readonly name: string;
  readonly lengthH: number;
  readonly widthH: number;
  readonly heightH: number;
  readonly surfaces: SurfaceSettings;
  /** Trim length typed by the painter, or null to use the room perimeter. */
  readonly trimLengthH: number | null;
  readonly doorCount: number;
  readonly windowCount: number;
  readonly openings: readonly Opening[];
  /** Labor-hours mode only. */
  readonly laborMinutes: number;
}

/** The painter's own prices in minor units. There are no built-in rates. */
export interface Rates {
  /** Per square unit, per coat. */
  readonly wallsMinor: number;
  readonly ceilingMinor: number;
  /** Per linear unit, per coat. */
  readonly trimMinor: number;
  /** Each, per coat. */
  readonly doorMinor: number;
  readonly windowMinor: number;
}

/** One paint product. Coverage 0 means no paint line. Both numbers are typed by the painter. */
export interface Paint {
  /** Square units one container covers, in hundredths. 0 turns the material line off. */
  readonly coverageHundredths: number;
  readonly containerPriceMinor: number;
  readonly markupBps: number;
}

export interface Acceptance {
  readonly name: string;
  readonly acceptedOn: DateKey;
  readonly method: AcceptMethod;
  readonly note: string;
}
export interface Decline {
  readonly declinedOn: DateKey;
  readonly note: string;
}
export interface VoidRecord {
  readonly voidedOn: DateKey;
  readonly reason: string;
  readonly from: Exclude<Status, 'void'>;
}

export interface Quote {
  readonly id: string;
  /** Assigned at creation, immutable, unique, never reused. */
  readonly number: number;
  /** The prefix in force at creation, so the printed number never changes. */
  readonly prefix: string;
  readonly customerName: string;
  readonly phone: string;
  readonly address: string;
  /** Three capital letters. Fixed once the quote has rooms. */
  readonly currency: string;
  /** Fixed once the quote has rooms. */
  readonly unit: UnitSystem;
  readonly discountMinor: number;
  /** Tax rate in basis points, 0 for none. */
  readonly taxBps: number;
  /** Labor-hours mode prices each room by minutes times the hourly rate. */
  readonly laborMode: boolean;
  readonly hourlyRateMinor: number;
  readonly rates: Rates;
  readonly paint: Paint;
  readonly rooms: readonly Room[];
  readonly status: Status;
  readonly createdOn: DateKey;
  readonly sentOn: DateKey | null;
  readonly acceptance: Acceptance | null;
  readonly decline: Decline | null;
  readonly voided: VoidRecord | null;
}

/** Remembers a number that belonged to a deleted draft so it is skipped for good. */
export interface Tombstone {
  readonly number: number;
  readonly deletedOn: DateKey;
}

export interface Settings {
  readonly businessName: string;
  readonly businessPhone: string;
  readonly businessAddress: string;
  /** 1 to 6 capital letters or digits. */
  readonly prefix: string;
  readonly terms: string;
  readonly currency: string;
  readonly unit: UnitSystem;
  readonly defaultCoats: number;
  /** The painter's own defaults, copied into each new quote. */
  readonly rates: Rates;
  readonly paint: Paint;
  readonly hourlyRateMinor: number;
  readonly setupDone: boolean;
}

export const ZERO_RATES: Rates = { wallsMinor: 0, ceilingMinor: 0, trimMinor: 0, doorMinor: 0, windowMinor: 0 };
export const NO_PAINT: Paint = { coverageHundredths: 0, containerPriceMinor: 0, markupBps: 0 };

export const DEFAULT_SETTINGS: Settings = {
  businessName: '', businessPhone: '', businessAddress: '', prefix: 'PB', terms: '', currency: 'USD', unit: 'ft',
  defaultCoats: 2, rates: ZERO_RATES, paint: NO_PAINT, hourlyRateMinor: 0, setupDone: false,
};

export const MAX_NAME = 80;
export const MAX_TEXT = 1000;
export const MAX_NOTE = 500;
export const MAX_ROOMS = 40;
export const MAX_OPENINGS = 20;
export const MAX_COATS = 4;
/** 9,999.99 feet or metres. */
export const MAX_DIMENSION_H = 999_999;
/** 999,999.99 square units for one opening. */
export const MAX_AREA_H = 99_999_999;
export const MAX_COUNT = 999;
/** 10,000 hours. */
export const MAX_MINUTES = 600_000;
export const MAX_NUMBER = 99_999;
