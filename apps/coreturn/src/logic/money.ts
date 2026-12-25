/** Sums are whole numbers of the smallest coin. `places` says how many of its digits stand behind the point. */
export type Places = 0 | 2 | 3;
export type Coin = { readonly symbol: string; readonly places: Places };

/** Below ten million dollars, so that thousands of charges still add up exactly. */
export const MOST_MONEY = 999_999_999;

export type MoneyRead =
  | { readonly ok: true; readonly minor: number }
  | { readonly ok: false; readonly why: 'empty' | 'zero' | 'unclear' | 'too-much' };

const no = (why: Extract<MoneyRead, { ok: false }>['why']): MoneyRead => ({ ok: false, why });

/** Splits "1,234.50" into its digits before and behind the point; null when the marks could mean two things. */
function split(text: string, places: Places): readonly [string, string] | null {
  const marks = text.replace(/\d/g, '');
  const grouped = (whole: string, mark: string): string | null =>
    new RegExp(`^\\d{1,3}(\\${mark}\\d{3})+$`).test(whole) ? whole.replaceAll(mark, '') : null;
  if (marks === '') return [text, ''];
  const last = marks.at(-1) ?? '.';
  if (places === 0) {
    const whole = grouped(text, last);
    return whole === null ? null : [whole, ''];
  }
  const at = text.lastIndexOf(last);
  const [head, tail] = [text.slice(0, at), text.slice(at + 1)];
  if (tail === '' || tail.length > places) return null;
  if (marks.length === 1) return [head === '' ? '0' : head, tail];
  const other = last === '.' ? ',' : '.';
  const whole = grouped(head, other);
  return whole === null ? null : [whole, tail];
}

/** Reads what was typed. Anything that is not plainly one sum is refused, never guessed. */
export function readMoney(typed: string, places: Places): MoneyRead {
  const text = typed.trim();
  if (text === '') return no('empty');
  if (!/^[\d.,]*\d[\d.,]*$/.test(text)) return no('unclear');
  const parts = split(text, places);
  if (parts === null) return no('unclear');
  const digits = parts[0] + parts[1].padEnd(places, '0');
  if (digits.replace(/^0+/, '').length > 9) return no('too-much');
  const minor = Number(digits);
  return minor === 0 ? no('zero') : { ok: true, minor };
}

/** Digits with a point and nothing else: for the CSV and for putting a sum back into a field. */
export function bareMoney(minor: number, places: Places): string {
  if (places === 0) return String(minor);
  const digits = String(minor).padStart(places + 1, '0');
  return `${digits.slice(0, -places)}.${digits.slice(-places)}`;
}

export function sayMoney(minor: number, { symbol, places }: Coin): string {
  const [whole = '0', rest] = bareMoney(minor, places).split('.');
  const figure = whole.replace(/\B(?=(\d{3})+$)/g, ',') + (rest === undefined ? '' : `.${rest}`);
  return `${symbol}${/[\p{L}.]$/u.test(symbol) ? ' ' : ''}${figure}`;
}

/** The same figure with another number of places, or null when it does not fit. */
export function rescale(minor: number, from: Places, to: Places): number | null {
  const next = (minor * 10 ** to) / 10 ** from;
  return Number.isSafeInteger(next) && next <= MOST_MONEY ? next : null;
}

export function isCoin(v: unknown): v is Coin {
  if (typeof v !== 'object' || v === null) return false;
  const { symbol, places } = v as Record<string, unknown>;
  return (
    typeof symbol === 'string' &&
    /^[\p{L}\p{Sc}.]{0,4}$/u.test(symbol) &&
    (places === 0 || places === 2 || places === 3)
  );
}
