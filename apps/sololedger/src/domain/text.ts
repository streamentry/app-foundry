import { MAX_TEXT } from './types.ts';

interface TextRule { readonly required?: boolean; readonly max?: number; readonly oneLine?: boolean }

/** Trims text, enforces a length cap and rejects control characters (newlines only in multi-line text). */
export function cleanText(value: string, label: string, rule: TextRule = {}): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const text = value.trim();
  if (rule.required && !text) throw new RangeError(`${label} is required`);
  if (text.length > (rule.max ?? MAX_TEXT)) throw new RangeError(`${label} is too long`);
  // eslint-disable-next-line no-control-regex -- rejecting control characters on purpose
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) throw new RangeError(`${label} has characters that cannot be stored`);
  if (rule.oneLine && /[\r\n\t]/.test(text)) throw new RangeError(`${label} must be one line`);
  return text;
}

export function cleanId(value: string, label = 'Id'): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new RangeError(`${label} is not valid`);
  return value;
}

export function intIn(value: number, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

export function oneOf<T extends string>(value: string, options: readonly T[], label: string): T {
  const found = options.find((o) => o === value);
  if (found === undefined) throw new RangeError(`${label} is not valid`);
  return found;
}
