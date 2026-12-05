/** The amount keypad as a pure state machine over canonical text ("." decimal, no grouping). */
import type { DecimalSep } from './decimalInput.ts';

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'back';

export const KEYPAD_LAYOUT: readonly (readonly KeypadKey[])[] = [
  ['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['.', '0', 'back'],
];

const MAX_WHOLE_DIGITS = 9;

/** Applies one key. Invalid presses (a third decimal, a second point, too many digits) leave the text unchanged. */
export function pressKey(text: string, key: KeypadKey): string {
  if (key === 'back') return text.slice(0, -1);
  if (key === '.') {
    if (text.includes('.')) return text;
    return text === '' ? '0.' : `${text}.`;
  }
  const dot = text.indexOf('.');
  if (dot >= 0) return text.length - dot - 1 >= 2 ? text : `${text}${key}`;
  if (text === '0') return key === '0' ? text : key;
  return text.length >= MAX_WHOLE_DIGITS ? text : `${text}${key}`;
}

/** What the amount well shows: the typed text with the device separator, or a zero placeholder. */
export function keypadDisplay(text: string, sep: DecimalSep): string {
  const shown = text === '' ? '0' : text;
  return sep === ',' ? shown.replace('.', ',') : shown;
}

/** Canonical text for an existing amount, to start an edit. 12345 gives "123.45", 12300 gives "123". */
export function amountToKeypadText(minor: number): string {
  const whole = Math.floor(minor / 100);
  const cents = minor % 100;
  if (cents === 0) return String(whole);
  return `${whole}.${String(cents).padStart(2, '0').replace(/0$/, '')}`;
}
