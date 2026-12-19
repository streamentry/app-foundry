/**
 * The typed amount as a canonical string ("0", "12", "-3.5", "0.") — always with "." as the decimal mark.
 * The keypad only ever produces strings that `isEntry` accepts, and saved values are checked the same way.
 */
export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '00' | 'decimal' | 'sign' | 'back' | 'clear';

/** Most digits an entry may hold (integer plus fraction). Beyond this a double loses precision. */
export const MAX_DIGITS = 12;

const ENTRY = /^-?(0|[1-9]\d*)(\.\d*)?$/;

export function isEntry(value: unknown): value is string {
  return typeof value === 'string' && ENTRY.test(value) && digitCount(value) <= MAX_DIGITS;
}

function digitCount(entry: string): number {
  return entry.replace(/[^0-9]/g, '').length;
}

/** Applies one key. Keys that cannot apply (a second decimal mark, a 13th digit) return the entry unchanged. */
export function press(entry: string, key: Key): string {
  const negative = entry.startsWith('-');
  const body = negative ? entry.slice(1) : entry;
  const withSign = (b: string): string => (negative && b !== '0' ? `-${b}` : b);
  switch (key) {
    case 'clear': return '0';
    case 'back': {
      const next = body.length <= 1 ? '0' : body.slice(0, -1);
      return withSign(next);
    }
    case 'sign': return negative ? body : body === '0' ? body : `-${body}`;
    case 'decimal': return body.includes('.') || digitCount(body) >= MAX_DIGITS ? entry : withSign(`${body}.`);
    default: {
      let next = body;
      for (const digit of key) {
        if (digitCount(next) >= MAX_DIGITS) break;
        next = next === '0' ? digit : next + digit;
      }
      return withSign(next);
    }
  }
}

/** The entry's numeric value ("12." → 12, "-0.5" → -0.5). */
export function entryValue(entry: string): number {
  const n = Number(entry.endsWith('.') ? entry.slice(0, -1) : entry);
  return Number.isFinite(n) ? n : 0;
}

/** Shows the entry with the locale's marks while typing; keeps a trailing decimal mark and trailing zeros. */
export function displayEntry(entry: string, decimal: string, group: string): string {
  const negative = entry.startsWith('-');
  const body = negative ? entry.slice(1) : entry;
  const [int = '0', frac] = body.split('.');
  let grouped = int;
  if (group && int.length > 4) {
    grouped = '';
    for (let i = 0; i < int.length; i += 1) {
      if (i > 0 && (int.length - i) % 3 === 0) grouped += group;
      grouped += int[i];
    }
  }
  return (negative ? '−' : '') + grouped + (frac === undefined ? '' : decimal + frac);
}

/** Turns a converted number back into an entry when the user swaps sides (limited to what the keypad could type). */
export function entryFromNumber(value: number, significant: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Number(value.toPrecision(Math.min(Math.max(significant, 1), MAX_DIGITS)));
  if (Math.abs(rounded) >= 1e12) return '0';
  let text = Math.abs(rounded) < 1e-6 ? '0' : String(rounded);
  if (text.includes('e')) text = rounded.toFixed(MAX_DIGITS).replace(/0+$/, '').replace(/\.$/, '');
  if (text === '-0') text = '0';
  const valid = (x: string): boolean => isEntry(x);
  while (!valid(text) && text.includes('.')) text = text.slice(0, -1).replace(/\.$/, '');
  return valid(text) ? text : '0';
}
