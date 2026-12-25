/**
 * Every length in Boltrun is a whole number of grains. A grain is 1/160 mm: a sixteenth of an inch is 254 of them and a
 * millimeter is 160, so both rulers land on the grid exactly, and so does half of anything that can be typed. Nothing is
 * ever converted; only the way a length is written changes with the ruler.
 */
export const MM = 160;
export const CM = 10 * MM;
export const METRE = 1000 * MM;
export const SIXTEENTH = 254;
export const INCH = 16 * SIXTEENTH;
export const YARD = 36 * INCH;

export type Ruler = 'inch' | 'metric';
export const RULERS: readonly Ruler[] = ['inch', 'metric'];

/** What a shop cuts from the bolt: eighths of a yard, or ten centimeters. */
export const orderStep = (ruler: Ruler): number => (ruler === 'inch' ? YARD / 8 : 10 * CM);
export const roundUp = (grains: number, step: number): number => Math.ceil(grains / step) * step;

export type Fraction = { readonly whole: number; readonly top: number; readonly bottom: number };
function reduce(parts: number, per: number): Fraction {
  let [top, bottom] = [parts % per, per];
  while (top > 0 && top % 2 === 0 && bottom % 2 === 0) [top, bottom] = [top / 2, bottom / 2];
  return { whole: Math.floor(parts / per), top, bottom: top === 0 ? 1 : bottom };
}
/** Inches to the nearest sixteenth. */
export const fraction = (grains: number): Fraction => reduce(Math.round(grains / SIXTEENTH), 16);
/** Yards to the nearest eighth. An order in yards is always a whole number of eighths. */
export const yardFraction = (grains: number): Fraction =>
  reduce(Math.round(grains / (YARD / 8)), 8);

const joined = ({ whole, top, bottom }: Fraction): string =>
  top === 0 ? String(whole) : `${whole > 0 ? `${whole} ` : ''}${top}/${bottom}`;
const decimal = (value: number, places: number): string => String(Number(value.toFixed(places)));

export const writeLength = (grains: number, ruler: Ruler): string =>
  ruler === 'inch' ? `${joined(fraction(grains))} in` : `${decimal(grains / CM, 1)} cm`;
export const writeOrder = (grains: number, ruler: Ruler): string =>
  ruler === 'inch' ? `${joined(yardFraction(grains))} yd` : `${decimal(grains / METRE, 2)} m`;

const PARTS: Readonly<Record<number, readonly [string, string]>> = {
  2: ['half', 'halves'],
  4: ['quarter', 'quarters'],
  8: ['eighth', 'eighths'],
  16: ['sixteenth', 'sixteenths'],
};
function spoken({ whole, top, bottom }: Fraction, one: string, many: string): string {
  if (top === 0) return `${whole} ${whole === 1 ? one : many}`;
  const part = `${top} ${PARTS[bottom]?.[top === 1 ? 0 : 1] ?? ''}`;
  return whole === 0
    ? `${part} of ${/^[aeiou]/.test(one) ? 'an' : 'a'} ${one}`
    : `${whole} and ${part} ${many}`;
}
const plural = (n: string, one: string): string => `${n} ${one}${n === '1' ? '' : 's'}`;
/** For a screen reader, which makes little of "24 1/2 in". */
export const sayLength = (grains: number, ruler: Ruler): string =>
  ruler === 'inch'
    ? spoken(fraction(grains), 'inch', 'inches')
    : plural(decimal(grains / CM, 1), 'centimeter');
export const sayOrder = (grains: number, ruler: Ruler): string =>
  ruler === 'inch'
    ? spoken(yardFraction(grains), 'yard', 'yards')
    : plural(decimal(grains / METRE, 2), 'meter');

/** A length while it is being typed. `part` is sixteenths of an inch, or millimeters after the point; null before any. */
export type Entry = {
  readonly whole: string;
  readonly part: number | null;
  /** The point has just been pressed and its digit is still to come. */
  readonly pointed?: true;
};
export const START_ENTRY: Entry = Object.freeze({ whole: '', part: null });
const MOST_DIGITS = 5;

export const FRACTION_KEYS = ['1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8', '1/16'] as const;
export type FractionKey = (typeof FRACTION_KEYS)[number];
const isFractionKey = (key: string): key is FractionKey =>
  (FRACTION_KEYS as readonly string[]).includes(key);
const sixteenths = (key: FractionKey): number => {
  const [top = 0, bottom = 1] = key.split('/').map(Number);
  return (top * 16) / bottom;
};

/** Digits count up in front; an eighth replaces the one before it; the sixteenth is laid on top and taken off again. */
export function press(entry: Entry, key: string, ruler: Ruler): Entry {
  const { whole, part } = entry;
  if (key === 'back')
    return part !== null ? { whole, part: null } : { whole: whole.slice(0, -1), part };
  if (ruler === 'inch' && isFractionKey(key)) {
    const [now, add] = [part ?? 0, sixteenths(key)];
    const odd = now % 2;
    const next = add === 1 ? now - odd + (1 - odd) : (now - odd === add ? 0 : add) + odd;
    return { whole, part: next === 0 ? null : next };
  }
  if (ruler === 'metric' && key === '.')
    return part === null ? { whole, part: 0, pointed: true } : entry;
  if (!/^\d$/.test(key)) return entry;
  if (ruler === 'metric' && part !== null)
    return entry.pointed ? { whole, part: Number(key) } : entry;
  const digits = `${whole}${key}`.replace(/^0+(?=\d)/, '');
  return digits.length > MOST_DIGITS ? entry : { whole: digits, part };
}

export function grainsOf({ whole, part }: Entry, ruler: Ruler): number {
  const [unit, small] = ruler === 'inch' ? [INCH, SIXTEENTH] : [CM, MM];
  return Number(whole || '0') * unit + (part ?? 0) * small;
}
/** To the nearest sixteenth or millimeter. A length that was measured with the other ruler may not be on this one. */
export function entryOf(grains: number, ruler: Ruler): Entry {
  const [per, small] = ruler === 'inch' ? [16, SIXTEENTH] : [10, MM];
  const parts = Math.round(grains / small);
  const [whole, part] = [Math.floor(parts / per), parts % per];
  return { whole: parts === 0 ? '' : String(whole), part: part === 0 ? null : part };
}
