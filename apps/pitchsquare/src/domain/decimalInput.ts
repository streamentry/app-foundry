/** Locale-aware decimal entry. User-typed text is rewritten to the canonical "." form before strict parsing. */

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

const DOT_GROUPED = /^(\s*-?)(\d{1,3}(?:\.\d{3})+)(?:,(\d+))?(\s*)$/;

/**
 * Rewrites user number text into the app's canonical "." form before strict parsing.
 * sep ".": returned unchanged. sep ",": dot thousands groups and a single "," decimal are converted;
 * anything else is returned unchanged so the strict parser rejects it with its existing message.
 */
export function normalizeDecimalInput(text: string, sep: DecimalSep): string {
  if (sep === '.') return text;
  const grouped = DOT_GROUPED.exec(text);
  if (grouped) {
    const [, lead = '', whole = '', frac, trail = ''] = grouped;
    return `${lead}${whole.replace(/\./g, '')}${frac === undefined ? '' : `.${frac}`}${trail}`;
  }
  if (!text.includes('.') && text.split(',').length === 2) return text.replace(',', '.');
  return text;
}

/** Swaps the canonical "." in an edit-box string for the device separator. */
export function withDecimalSep(canonical: string, sep: DecimalSep): string {
  return sep === '.' ? canonical : canonical.replace('.', sep);
}
