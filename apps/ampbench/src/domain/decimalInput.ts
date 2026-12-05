/**
 * Locale-aware decimal entry. iOS `decimal-pad` offers only the region's decimal separator, so in comma regions
 * users type "125,50". These pure helpers rewrite that into the canonical "." form before strict parsing, and
 * turn stored numbers back into text the same keyboard can edit. Backups and exports stay "."-only.
 */

export type DecimalSeparator = '.' | ',';

/** The device's decimal separator ("." or ","), from Intl with the default locale. */
export function deviceDecimalSeparator(): DecimalSeparator {
  // format(), not formatToParts(): Hermes on iOS does not implement formatToParts.
  try {
    return new Intl.NumberFormat(undefined, { useGrouping: false }).format(1.5).includes(',') ? ',' : '.';
  } catch {
    return '.';
  }
}

const DOT_GROUPED = /^([+-]?)(\d{1,3}(?:\.\d{3})+)(?:,(\d*))?$/;

/**
 * Rewrites user number text into the app's canonical "." form before strict parsing.
 * "." : returned unchanged. ",": "1.250" / "1.250,5" become "1250" / "1250.5"; text with exactly one "," and
 * no "." swaps it for "."; anything else (including "12.5" and invalid text) is returned unchanged.
 * Surrounding whitespace is preserved for the existing parser to trim.
 */
export function normalizeDecimalInput(text: string, sep: DecimalSeparator): string {
  if (sep === '.') return text;
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  const lead = match?.[1] ?? '';
  const core = match?.[2] ?? text;
  const trail = match?.[3] ?? '';
  const grouped = DOT_GROUPED.exec(core);
  if (grouped) {
    const fraction = grouped[3];
    return `${lead}${grouped[1] ?? ''}${(grouped[2] ?? '').replace(/\./g, '')}${fraction === undefined ? '' : `.${fraction}`}${trail}`;
  }
  const commas = core.split(',').length - 1;
  if (commas === 1 && !core.includes('.')) return `${lead}${core.replace(',', '.')}${trail}`;
  return text;
}

/** Canonical "." number text as editable field text for the given separator (for a TextInput's value). */
export function toEditText(canonical: string, sep: DecimalSeparator = '.'): string {
  return sep === '.' ? canonical : canonical.replace('.', ',');
}

/**
 * Display only: rewrites the decimal point between digits ("9.2", "230 ÷ 2.5") to the device
 * separator. Stored values, CSV and saved sheets keep the canonical "." form.
 */
export function localizeDecimals(text: string, sep: DecimalSeparator): string {
  return sep === '.' ? text : text.replace(/(\d)\.(\d)/g, '$1,$2');
}
