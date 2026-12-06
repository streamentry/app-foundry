/** Decimal-separator handling for typed numbers. Pure, no React Native import, so it runs under Node tests. */

export type DecimalSep = '.' | ',';

/** The device's decimal separator ("." or ","), from Intl with the default locale. */
export function deviceDecimalSeparator(): DecimalSep {
  // format(), not formatToParts(): Hermes on iOS does not implement formatToParts.
  try {
    return new Intl.NumberFormat(undefined, { useGrouping: false }).format(1.5).includes(',') ? ',' : '.';
  } catch {
    return '.';
  }
}

const DOT_GROUPED = /^(\s*-?)([1-9]\d{0,2}(?:\.\d{3})+)(?:,(\d+))?(\s*)$/;

/**
 * A dot is thousands grouping only when nothing else reading is possible: several groups ("1.250.000"),
 * a decimal comma after it ("1.250,5"), or one 3-digit group whose digits cannot be decimals because the
 * test allows fewer than three ("1.250" at 0 to 2 decimals). Otherwise it is a dot decimal ("1.250" at 3).
 */
function isGrouping(whole: string, commaFrac: string | undefined, decimals: number | undefined): boolean {
  if (commaFrac !== undefined || whole.split('.').length > 2) return true;
  return decimals !== undefined && decimals < 3;
}

/**
 * Rewrites user number text into the app's canonical "." form before strict parsing.
 * sep ".": returned unchanged. sep ",": dot-grouped thousands ("1.250" only when `decimals` is under 3, "1.250,5") and a single
 * decimal comma ("125,50") become canonical; anything else is returned unchanged so the strict
 * parser keeps rejecting invalid text (and a dot decimal such as "12.5" still works).
 */
export function normalizeDecimalInput(text: string, sep: DecimalSep, decimals?: number): string {
  if (sep !== ',') return text;
  const grouped = DOT_GROUPED.exec(text);
  if (grouped && isGrouping(grouped[2] ?? '', grouped[3], decimals)) {
    const [, lead = '', whole = '', frac, trail = ''] = grouped;
    return `${lead}${whole.replace(/\./g, '')}${frac === undefined ? '' : `.${frac}`}${trail}`;
  }
  const commas = text.split(',').length - 1;
  if (commas === 1 && !text.includes('.')) return text.replace(',', '.');
  return text;
}

/** Swaps the canonical "." in generated edit text for the device separator. */
export function toEditText(canonical: string, sep: DecimalSep): string {
  return sep === ',' ? canonical.replace('.', ',') : canonical;
}

/**
 * Display only (placeholders, examples): with sep "," swaps "." and "," between digits, so
 * "e.g. 250,000.00" reads "e.g. 250.000,00". Text with sep "." is returned unchanged.
 */
export function localizeNumberText(text: string, sep: '.' | ','): string {
  return sep === '.' ? text : text.replace(/(\d)([.,])(?=\d)/g, (_m, d: string, s: string) => `${d}${s === '.' ? ',' : '.'}`);
}
