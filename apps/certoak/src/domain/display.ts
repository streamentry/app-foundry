/**
 * CertOak display helpers: dates written out in words for screen readers and printed summaries.
 * Pure functions only. Takes plain YYYY-MM-DD text so it has no runtime dependency on certs.ts.
 */

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** '2026-12-04' → '4 December 2026'. Throws RangeError for malformed or non-existent dates. */
export function spokenDate(key: string): string {
  const m = DATE_RE.exec(key);
  if (!m) throw new RangeError('Dates must look like 2026-12-04');
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('That date does not exist');
  }
  return `${d} ${MONTHS[mo - 1]} ${y}`;
}

/** '2025-01-01', '2027-12-31' → '1 January 2025 to 31 December 2027'. */
export function spokenRange(start: string, end: string): string {
  return `${spokenDate(start)} to ${spokenDate(end)}`;
}
