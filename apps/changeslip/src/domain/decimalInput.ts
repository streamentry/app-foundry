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
 * Rewrites user number text into the app's canonical "." form before strict parsing.
 * sep ".": returned unchanged. sep ",": dot-grouped thousands ("1.250", "1.250,5") and a single
 * decimal comma ("125,50") become canonical; anything else is returned unchanged so the strict
 * parser keeps rejecting invalid text (and a dot decimal such as "12.5" still works).
 */
export function normalizeDecimalInput(text: string, sep: DecimalSep): string {
  if (sep !== ',') return text;
  const grouped = DOT_GROUPED.exec(text);
  if (grouped) {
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
