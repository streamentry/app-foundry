/**
 * Lengths as a tape gives them. One unit is an eightieth of a millimeter: a millimeter is 80 units and a sixteenth of an
 * inch is exactly 127, so both kinds of tape are stored without rounding and nothing drifts when the system is changed.
 */
export type Length = number;
export type System = 'feet' | 'meters';

export const MM = 80;
export const SIXTEENTH = 127;
export const INCH = 16 * SIXTEENTH;
export const FOOT = 12 * INCH;
/** 300 m. Nobody runs a tape further than that across a garden. */
export const LONGEST = 300_000 * MM;

export type ReadError =
  'empty' | 'zero' | 'not_a_number' | 'inches_over' | 'not_sixteenths' | 'too_long';
export type Read =
  { readonly ok: true; readonly length: Length } | { readonly ok: false; readonly why: ReadError };
export type TapeFields = {
  readonly feet: string;
  readonly inches: string;
  readonly meters: string;
};
export const NO_FIELDS: TapeFields = { feet: '', inches: '', meters: '' };

const no = (why: ReadError): Read => ({ ok: false, why });

/** Digits of Arabic and Persian keyboards become 0 to 9. Everything else stays as typed. */
export const latinDigits = (text: string): string =>
  text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .trim();

const finish = (units: number): Read => {
  if (units === 0) return no('zero');
  return units > LONGEST ? no('too_long') : { ok: true, length: units };
};

/** A part of an inch in sixteenths, from "3/4" or from the digits after a decimal mark. */
function sixteenths(over: number, under: number): number | ReadError {
  if (under === 0 || over >= under) return 'not_a_number';
  return (over * 16) % under === 0 ? (over * 16) / under : 'not_sixteenths';
}

function inchesOf(text: string): number | ReadError {
  if (text === '') return 0;
  const form = /^(?:(\d+)|(?:(\d+) +)?(\d{1,2})\/(\d{1,2})|(\d*)[.,](\d{1,4}))$/.exec(text);
  if (form === null) return /^\d*[.,]\d{5,}$/.test(text) ? 'not_sixteenths' : 'not_a_number';
  const [, whole, before, over, under, units, decimals] = form;
  if (whole !== undefined) return Number(whole) * 16;
  const part =
    decimals === undefined
      ? sixteenths(Number(over), Number(under))
      : sixteenths(Number(decimals), 10 ** decimals.length);
  return typeof part === 'string' ? part : Number(before ?? units ?? 0) * 16 + part;
}

/** Whole feet and inches with a fraction ("3 1/2", "3/4") or a decimal that is a sixteenth ("3.5"). */
export function readFeet(feet: string, inches: string): Read {
  const [f, i] = [latinDigits(feet), latinDigits(inches)];
  if (f === '' && i === '') return no('empty');
  if (!/^\d*$/.test(f)) return no('not_a_number');
  const part = inchesOf(i);
  if (typeof part === 'string') return no(part);
  if (Number(f) > 0 && part >= 12 * 16) return no('inches_over');
  return finish(Number(f) * FOOT + part * SIXTEENTH);
}

/** Meters with at most three decimals. A comma is a decimal mark; there is no thousands mark. */
export function readMeters(text: string): Read {
  const t = latinDigits(text);
  if (t === '') return no('empty');
  const form = /^(\d*)(?:[.,](\d{1,3}))?$/.exec(t);
  if (form === null || t.length === 0) return no('not_a_number');
  const mm = Number(form[1] || 0) * 1000 + Number((form[2] ?? '').padEnd(3, '0'));
  return finish(mm * MM);
}

const divisor = (a: number, b: number): number => (b === 0 ? a : divisor(b, a % b));

function inchWords(sixteenthsLeft: number): string {
  const whole = Math.floor(sixteenthsLeft / 16);
  const rest = sixteenthsLeft % 16;
  if (rest === 0) return String(whole);
  const by = divisor(16, rest);
  return `${whole === 0 ? '' : `${whole} `}${rest / by}/${16 / by}`;
}

/** What stands in the fields when a length is opened again. */
export function tapeFields(length: Length, system: System): TapeFields {
  if (system === 'meters') {
    const mm = Math.max(1, Math.round(length / MM));
    const decimals = String(mm % 1000)
      .padStart(3, '0')
      .replace(/0+$/, '');
    const whole = String(Math.floor(mm / 1000));
    return { ...NO_FIELDS, meters: decimals === '' ? whole : `${whole}.${decimals}` };
  }
  const all = Math.max(1, Math.round(length / SIXTEENTH));
  const feet = Math.floor(all / 192);
  const left = all % 192;
  return {
    ...NO_FIELDS,
    feet: feet === 0 ? '' : String(feet),
    inches: left === 0 ? '' : inchWords(left),
  };
}

const read = (fields: TapeFields, system: System): Read =>
  system === 'meters' ? readMeters(fields.meters) : readFeet(fields.feet, fields.inches);

/** Reads the fields of a form. Fields nobody touched give back the stored length, to the unit. */
export function readTape(fields: TapeFields, system: System, stored: Length | null): Read {
  if (stored !== null) {
    const was = tapeFields(stored, system);
    const same =
      was.feet === fields.feet && was.inches === fields.inches && was.meters === fields.meters;
    if (same) return { ok: true, length: stored };
  }
  return read(fields, system);
}

function sayFeet(sixteenthsAll: number): string {
  const feet = Math.floor(sixteenthsAll / 192);
  const left = sixteenthsAll % 192;
  if (feet === 0) return `${inchWords(left)} in`;
  return left === 0 ? `${feet} ft` : `${feet} ft ${inchWords(left)} in`;
}
const sayMillimeters = (mm: number): string => (mm < 1000 ? `${mm / 10} cm` : `${mm / 1000} m`);

/** "14 ft 3 in" or "4.35 m". A length that was taken with the other tape is rounded and says "about". */
export function sayLength(length: Length, system: System): string {
  if (system === 'feet') {
    if (length % SIXTEENTH === 0) return sayFeet(length / SIXTEENTH);
    const quarters = Math.round(length / (4 * SIXTEENTH)) * 4;
    return `about ${sayFeet(quarters === 0 ? 1 : quarters)}`;
  }
  if (length % MM === 0) return sayMillimeters(length / MM);
  const mm = Math.round(length / MM);
  return `about ${sayMillimeters(mm < 1000 ? Math.max(1, mm) : Math.round(mm / 10) * 10)}`;
}
