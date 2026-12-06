import { assertDateKey } from './dates.ts';
import { MAX_BPS, MAX_MONEY_MINOR } from './money.ts';
import {
  MAX_AREA_H, MAX_COATS, MAX_COUNT, MAX_DIMENSION_H, MAX_MINUTES, MAX_NAME, MAX_NOTE, MAX_NUMBER, MAX_OPENINGS, MAX_ROOMS, MAX_TEXT,
  METHODS, STATUSES, SURFACES, UNIT_SYSTEMS,
  type Acceptance, type Decline, type Opening, type Paint, type Quote, type Rates, type Room, type Settings, type SurfaceSettings,
  type Tombstone, type VoidRecord,
} from './types.ts';

export function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

export function assertInt(value: number, min: number, max: number, label: string): number {
  if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

export function assertCurrency(code: string): string {
  if (!/^[A-Z]{3}$/.test(code)) throw new RangeError('Currency must be a three-letter code such as USD');
  return code;
}

export function assertPrefix(value: string): string {
  const prefix = cleanText(value, 6, 'Quote prefix', true).toUpperCase();
  if (!/^[A-Z0-9]{1,6}$/.test(prefix)) throw new RangeError('The quote prefix is 1 to 6 letters or digits');
  return prefix;
}

export function makeOpening(input: Opening): Opening {
  if (!input.id) throw new RangeError('Missing id');
  return {
    id: input.id,
    label: cleanText(input.label, MAX_NAME, 'Opening label'),
    count: assertInt(input.count, 1, MAX_COUNT, 'Opening count'),
    areaHundredths: assertInt(input.areaHundredths, 1, MAX_AREA_H, 'Opening area'),
  };
}

export function makeSurfaces(input: SurfaceSettings): SurfaceSettings {
  const out = {} as Record<(typeof SURFACES)[number], { on: boolean; coats: number }>;
  for (const s of SURFACES) {
    const v = input[s];
    if (!v || typeof v.on !== 'boolean') throw new RangeError('Surface settings are incomplete');
    out[s] = { on: v.on, coats: assertInt(v.coats, 1, MAX_COATS, 'Coats') };
  }
  return out;
}

export function makeRoom(input: Room): Room {
  if (!input.id) throw new RangeError('Missing id');
  if (input.openings.length > MAX_OPENINGS) throw new RangeError(`A room holds at most ${MAX_OPENINGS} openings`);
  const openings = input.openings.map(makeOpening);
  if (new Set(openings.map((o) => o.id)).size !== openings.length) throw new RangeError('Duplicate opening ids');
  return {
    id: input.id,
    name: cleanText(input.name, MAX_NAME, 'Room name', true),
    lengthH: assertInt(input.lengthH, 1, MAX_DIMENSION_H, 'Length'),
    widthH: assertInt(input.widthH, 1, MAX_DIMENSION_H, 'Width'),
    heightH: assertInt(input.heightH, 1, MAX_DIMENSION_H, 'Height'),
    surfaces: makeSurfaces(input.surfaces),
    trimLengthH: input.trimLengthH === null ? null : assertInt(input.trimLengthH, 1, MAX_DIMENSION_H * 4, 'Trim length'),
    doorCount: assertInt(input.doorCount, 0, MAX_COUNT, 'Door count'),
    windowCount: assertInt(input.windowCount, 0, MAX_COUNT, 'Window count'),
    openings,
    laborMinutes: assertInt(input.laborMinutes, 0, MAX_MINUTES, 'Labor time'),
  };
}

export function makeRates(input: Rates): Rates {
  const money = (n: number, label: string) => assertInt(n, 0, MAX_MONEY_MINOR, label);
  return {
    wallsMinor: money(input.wallsMinor, 'Walls rate'), ceilingMinor: money(input.ceilingMinor, 'Ceiling rate'),
    trimMinor: money(input.trimMinor, 'Trim rate'), doorMinor: money(input.doorMinor, 'Door rate'),
    windowMinor: money(input.windowMinor, 'Window rate'),
  };
}

export function makePaint(input: Paint): Paint {
  return {
    coverageHundredths: assertInt(input.coverageHundredths, 0, MAX_AREA_H, 'Coverage'),
    containerPriceMinor: assertInt(input.containerPriceMinor, 0, MAX_MONEY_MINOR, 'Container price'),
    markupBps: assertInt(input.markupBps, 0, MAX_BPS, 'Markup'),
  };
}

export function makeAcceptance(input: Acceptance): Acceptance {
  if (!METHODS.includes(input.method)) throw new RangeError('Choose how the quote was accepted');
  return {
    name: cleanText(input.name, MAX_NAME, 'Name', true), acceptedOn: assertDateKey(input.acceptedOn),
    method: input.method, note: cleanText(input.note, MAX_NOTE, 'Note'),
  };
}

export const makeDecline = (input: Decline): Decline => ({
  declinedOn: assertDateKey(input.declinedOn), note: cleanText(input.note, MAX_NOTE, 'Note'),
});

export function makeVoid(input: VoidRecord): VoidRecord {
  if (!STATUSES.includes(input.from) || (input.from as string) === 'void') throw new RangeError('A void record needs the earlier status');
  return { voidedOn: assertDateKey(input.voidedOn), reason: cleanText(input.reason, MAX_NOTE, 'Reason', true), from: input.from };
}

export const makeTombstone = (input: Tombstone): Tombstone => ({
  number: assertInt(input.number, 1, MAX_NUMBER, 'Quote number'), deletedOn: assertDateKey(input.deletedOn),
});

/** Records must agree with the status: nothing extra, nothing missing. */
function assertRecords(q: Quote): void {
  const has = { sent: q.sentOn !== null, acc: q.acceptance !== null, dec: q.decline !== null, voided: q.voided !== null };
  const sentSince = q.status === 'sent' || q.status === 'accepted' || q.status === 'declined';
  const ok = (q.status === 'draft' && !has.sent && !has.acc && !has.dec && !has.voided)
    || (q.status === 'sent' && has.sent && !has.acc && !has.dec && !has.voided)
    || (q.status === 'accepted' && has.sent && has.acc && !has.dec && !has.voided)
    || (q.status === 'declined' && has.sent && !has.acc && has.dec && !has.voided)
    || (q.status === 'void' && has.voided && !has.acc);
  if (!ok || (sentSince && !has.sent)) throw new RangeError('The quote records do not match its status');
}

export function makeQuote(input: Quote): Quote {
  if (!input.id) throw new RangeError('Missing id');
  if (!STATUSES.includes(input.status)) throw new RangeError('Unknown status');
  if (!UNIT_SYSTEMS.includes(input.unit)) throw new RangeError('Choose feet or metres');
  if (input.rooms.length > MAX_ROOMS) throw new RangeError(`A quote holds at most ${MAX_ROOMS} rooms`);
  const rooms = input.rooms.map(makeRoom);
  if (new Set(rooms.map((r) => r.id)).size !== rooms.length) throw new RangeError('Duplicate room ids');
  if (new Set(rooms.flatMap((r) => r.openings.map((o) => o.id))).size !== rooms.reduce((n, r) => n + r.openings.length, 0)) {
    throw new RangeError('Duplicate opening ids');
  }
  const quote: Quote = {
    id: input.id,
    number: assertInt(input.number, 1, MAX_NUMBER, 'Quote number'),
    prefix: assertPrefix(input.prefix),
    customerName: cleanText(input.customerName, MAX_NAME, 'Customer name', true),
    phone: cleanText(input.phone, 40, 'Phone'),
    address: cleanText(input.address, MAX_TEXT, 'Job address'),
    currency: assertCurrency(input.currency),
    unit: input.unit,
    discountMinor: assertInt(input.discountMinor, 0, MAX_MONEY_MINOR, 'Discount'),
    taxBps: assertInt(input.taxBps, 0, MAX_BPS, 'Tax rate'),
    laborMode: Boolean(input.laborMode),
    hourlyRateMinor: assertInt(input.hourlyRateMinor, 0, MAX_MONEY_MINOR, 'Hourly rate'),
    rates: makeRates(input.rates),
    paint: makePaint(input.paint),
    rooms,
    status: input.status,
    createdOn: assertDateKey(input.createdOn),
    sentOn: input.sentOn === null ? null : assertDateKey(input.sentOn),
    acceptance: input.acceptance === null ? null : makeAcceptance(input.acceptance),
    decline: input.decline === null ? null : makeDecline(input.decline),
    voided: input.voided === null ? null : makeVoid(input.voided),
  };
  assertRecords(quote);
  return quote;
}

export function makeSettings(input: Settings): Settings {
  if (!UNIT_SYSTEMS.includes(input.unit)) throw new RangeError('Choose feet or metres');
  return {
    businessName: cleanText(input.businessName, MAX_NAME, 'Business name'),
    businessPhone: cleanText(input.businessPhone, 40, 'Business phone'),
    businessAddress: cleanText(input.businessAddress, MAX_TEXT, 'Business address'),
    prefix: assertPrefix(input.prefix),
    terms: cleanText(input.terms, MAX_TEXT, 'Terms'),
    currency: assertCurrency(input.currency),
    unit: input.unit,
    defaultCoats: assertInt(input.defaultCoats, 1, MAX_COATS, 'Default coats'),
    rates: makeRates(input.rates),
    paint: makePaint(input.paint),
    hourlyRateMinor: assertInt(input.hourlyRateMinor, 0, MAX_MONEY_MINOR, 'Hourly rate'),
    setupDone: Boolean(input.setupDone),
  };
}
