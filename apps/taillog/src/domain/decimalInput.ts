/** The device's decimal separator ("." or ","), from Intl with the default locale. */
export function deviceDecimalSeparator(): '.' | ',' {
  // format(), not formatToParts(): Hermes on iOS does not implement formatToParts.
  try {
    return new Intl.NumberFormat(undefined, { useGrouping: false }).format(1.5).includes(',') ? ',' : '.';
  } catch {
    return '.';
  }
}

/**
 * Rewrites user number text into the app's canonical "." form before strict parsing.
 * sep ".": returned unchanged. sep ",": dot-grouped thousands ("1.250", "1.250,5") and a single
 * "," decimal ("125,50") become canonical; anything else is returned unchanged so the strict
 * parser can reject it. Surrounding whitespace and a leading "-" are preserved.
 */
export function normalizeDecimalInput(text: string, sep: '.' | ','): string {
  if (sep === '.') return text;
  const lead = text.match(/^\s*/)?.[0] ?? '';
  const trail = text.slice(lead.length).match(/\s*$/)?.[0] ?? '';
  const core = text.slice(lead.length, text.length - trail.length);
  const sign = core.startsWith('-') ? '-' : '';
  const body = core.slice(sign.length);
  let out: string | null = null;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(body)) out = body.replace(/\./g, '').replace(',', '.');
  else if (/^[^.,]*,[^.,]*$/.test(body)) out = body.replace(',', '.');
  return out === null ? text : `${lead}${sign}${out}${trail}`;
}

/**
 * Display only (placeholders, examples): with sep "," swaps "." and "," between digits, so
 * "e.g. 250,000.00" reads "e.g. 250.000,00". Text with sep "." is returned unchanged.
 */
export function localizeNumberText(text: string, sep: '.' | ','): string {
  return sep === '.' ? text : text.replace(/(\d)([.,])(?=\d)/g, (_m, d: string, s: string) => `${d}${s === '.' ? ',' : '.'}`);
}
