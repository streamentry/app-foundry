/** Sums are whole numbers of the smallest coin. Each sum carries its own mark and digits, so a later change of the
 * settings cannot change what an older sum means. */
export type Places = 0 | 2 | 3;
export type Coin = { readonly mark: string; readonly places: Places };
export type Sum = Coin & { readonly minor: number };

export const PLACES: readonly Places[] = [0, 2, 3];
export const MOST_MINOR = 100_000_000_000;
export const MOST_MARK = 4;

export type SumFault = 'empty' | 'shape' | 'big';
export type SumRead =
  { readonly ok: true; readonly minor: number } | { readonly ok: false; readonly why: SumFault };

const GROUPED = /^[1-9]\d{0,2}(?:([.,' ])\d{3})(?:\1\d{3})*$/;

/** Splits into whole part and decimals, or null when the text is odd or could be read two ways. */
function split(text: string, places: Places): readonly [string, string] | null {
  const last = Math.max(text.lastIndexOf('.'), text.lastIndexOf(','));
  const tail = last < 0 ? '' : text.slice(last + 1);
  const head = last < 0 ? text : text.slice(0, last);
  const mark = text.charAt(last);
  const plain = /^\d+$/.test(text);
  if (plain) return [text, ''];
  const grouped = GROUPED.test(text);
  const decimal =
    last > 0 &&
    places > 0 &&
    /^\d+$/.test(tail) &&
    tail.length <= places &&
    !head.includes(mark) &&
    (/^\d+$/.test(head) || GROUPED.test(head));
  // Three digits after a comma can be thousands or thousandths. After a point they are read the way the app writes them.
  if (grouped && decimal && mark !== '.') return null;
  if (!grouped && !decimal) return null;
  return decimal ? [head.replace(/\D/g, ''), tail] : [text.replace(/\D/g, ''), ''];
}

export function readSum(typed: string, places: Places): SumRead {
  const text = typed.trim().replace(/[\u00a0\u202f]/g, ' ');
  if (text === '') return { ok: false, why: 'empty' };
  const found = split(text, places);
  if (found === null) return { ok: false, why: 'shape' };
  const [whole, rest] = found;
  const minor = Number(whole + rest.padEnd(places, '0'));
  return Number.isSafeInteger(minor) && minor <= MOST_MINOR
    ? { ok: true, minor }
    : { ok: false, why: 'big' };
}

/** Plain figure for a field or a table: "1250.00". */
export function sumText({ minor, places }: Sum): string {
  const digits = String(minor).padStart(places + 1, '0');
  return places === 0 ? digits : `${digits.slice(0, -places)}.${digits.slice(-places)}`;
}
/** For reading: "$1,250.00", "VND 500,000". */
export function saySum(sum: Sum): string {
  const [whole = '', rest] = sumText(sum).split('.');
  const figure = whole.replace(/\B(?=(\d{3})+$)/g, ',') + (rest === undefined ? '' : `.${rest}`);
  return /\p{L}$/u.test(sum.mark) ? `${sum.mark} ${figure}` : `${sum.mark}${figure}`;
}
