import type { Milli, Unit } from './types.ts';

/** `whole`: counted in pieces, so it cannot be split. */
export const UNITS: Readonly<Record<Unit, { readonly one: string; readonly many: string; readonly spoken: string; readonly whole: boolean }>> = {
  portion: { one: 'portion', many: 'portions', spoken: 'portions', whole: true },
  each: { one: 'piece', many: 'pieces', spoken: 'pieces', whole: true },
  tray: { one: 'tray', many: 'trays', spoken: 'trays', whole: true },
  kg: { one: 'kg', many: 'kg', spoken: 'kilograms', whole: false },
  g: { one: 'g', many: 'g', spoken: 'grams', whole: false },
  lb: { one: 'lb', many: 'lb', spoken: 'pounds', whole: false },
  oz: { one: 'oz', many: 'oz', spoken: 'ounces', whole: false },
  L: { one: 'L', many: 'L', spoken: 'litres', whole: false },
  qt: { one: 'qt', many: 'qt', spoken: 'quarts', whole: false },
  gal: { one: 'gal', many: 'gal', spoken: 'gallons', whole: false },
};
export const UNIT_IDS = Object.keys(UNITS) as readonly Unit[];
export const isUnit = (v: unknown): v is Unit => typeof v === 'string' && Object.hasOwn(UNITS, v);

/** 99,999 of any unit. */
export const MAX_MILLI = 99_999_000;
export const MAX_CUSTOMERS = 99_999;

export type Parsed = { readonly ok: true; readonly milli: Milli } | { readonly ok: false; readonly why: 'empty' | 'number' | 'separator' | 'whole' | 'large' };

/** Comma or point as the decimal mark. "1,250" could be a thousand or one and a quarter, so it is refused. */
export function parseAmount(text: string, unit: Unit): Parsed {
  const t = text.trim();
  if (t === '') return { ok: false, why: 'empty' };
  if (/^[1-9]\d*[.,]\d{3}$/.test(t)) return { ok: false, why: 'separator' };
  if (!/^(\d+([.,]\d{1,3})?|[.,]\d{1,3})$/.test(t)) return { ok: false, why: 'number' };
  const milli = Math.round(Number(t.replace(',', '.')) * 1000);
  if (milli > MAX_MILLI) return { ok: false, why: 'large' };
  if (UNITS[unit].whole && milli % 1000 !== 0) return { ok: false, why: 'whole' };
  return { ok: true, milli };
}

export const WHY: Readonly<Record<Exclude<Parsed, { ok: true }>['why'], string>> = {
  empty: 'Enter a number.',
  number: 'Use a number, like 2.5.',
  separator: 'Write 1250 or 1.25.',
  whole: 'Use a whole number.',
  large: 'That is more than this app can hold.',
};

export function parseCount(text: string): number | null {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n > 0 && n <= MAX_CUSTOMERS ? n : null;
}

export const amountText = (milli: Milli): string => String(milli / 1000);
export const unitText = (milli: Milli, unit: Unit): string => (milli === 1000 ? UNITS[unit].one : UNITS[unit].many);
/** Joined by a no-break space, so a number never ends a line without its unit. */
export const withUnit = (milli: Milli, unit: Unit): string => `${amountText(milli)}\u00a0${unitText(milli, unit)}`;
/** For figures worked out per 100 customers, where thousandths would only look exact. */
export const roughly = (milli: number, unit: Unit): string => {
  const n = milli / 1000;
  const shown = Number(n.toFixed(n >= 20 ? 0 : n >= 1 ? 1 : 2));
  return `${shown}\u00a0${shown === 1 ? UNITS[unit].one : UNITS[unit].many}`;
};

const DAY_MIN = 1440;
export function clockText(minute: number, h24: boolean): string {
  const m = ((minute % DAY_MIN) + DAY_MIN) % DAY_MIN;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  return h24 ? `${String(h).padStart(2, '0')}:${mm}` : `${h % 12 === 0 ? 12 : h % 12}:${mm} ${h < 12 ? 'am' : 'pm'}`;
}
