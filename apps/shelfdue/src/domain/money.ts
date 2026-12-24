import { MAX_PRICE } from './shop.ts';

export interface Currency {
  /** Shown before the amount; may be empty. */
  readonly symbol: string;
  /** 2 for currencies with cents, 0 for those without. */
  readonly decimals: 0 | 2;
}

/**
 * Reads a typed price into minor units. Accepts a comma or a point before the cents. Empty means no price (null);
 * anything that is not a plain amount is `undefined`.
 */
export function readPrice(text: string, decimals: 0 | 2): number | null | undefined {
  const t = text.trim();
  if (t === '') return null;
  const m = decimals === 2 ? /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(t) : /^(\d{1,8})$/.exec(t);
  if (!m) return undefined;
  const minor =
    decimals === 2 ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : Number(m[1]);
  return minor <= MAX_PRICE ? minor : undefined;
}

const grouped = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** An amount without its symbol: "1,204.50". */
export function plainMoney(minor: number, decimals: 0 | 2): string {
  const whole = Math.round(minor);
  if (decimals === 0) return grouped(whole);
  return `${grouped(Math.floor(whole / 100))}.${String(whole % 100).padStart(2, '0')}`;
}

export const showMoney = (minor: number, c: Currency): string =>
  `${c.symbol}${plainMoney(minor, c.decimals)}`;

/** What a saved price looks like in its entry field. */
export const priceText = (minor: number | null, decimals: 0 | 2): string =>
  minor === null ? '' : plainMoney(minor, decimals).replace(/,/g, '');
