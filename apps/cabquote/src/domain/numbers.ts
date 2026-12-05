import type { Counters, Quote, Settings, Tombstone } from './types.ts';

const pad = (n: number): string => String(n).padStart(4, '0');

export function formatQuoteLabel(number: number): string {
  return `Q-${pad(number)}`;
}

export function formatInvoiceLabel(prefix: string, number: number): string {
  return `${prefix}-${pad(number)}`;
}

/** Normalises an invoice prefix: 1 to 6 letters or digits, upper case. */
export function normalizePrefix(text: string): string {
  const prefix = text.trim().toUpperCase();
  if (!/^[A-Z0-9]{1,6}$/.test(prefix)) throw new RangeError('The invoice prefix is 1 to 6 letters or digits, like INV');
  return prefix;
}

/** The numbers that were used and then skipped: deleted drafts. Shown so a gap is explained, never filled. */
export function skippedQuoteNumbers(tombstones: readonly Tombstone[]): readonly number[] {
  return [...tombstones].map((t) => t.number).sort((a, b) => a - b);
}

/** Gaps in the quote sequence that no record explains. Always empty unless the data was edited by hand. */
export function unexplainedQuoteGaps(quotes: readonly Quote[], tombstones: readonly Tombstone[], counters: Counters): readonly number[] {
  const known = new Set<number>([...quotes.map((q) => q.number), ...tombstones.map((t) => t.number)]);
  const gaps: number[] = [];
  for (let n = 1; n < counters.nextQuote; n += 1) if (!known.has(n)) gaps.push(n);
  return gaps;
}

/** Counters after restoring a backup: never lower than the current ones, so issued numbers are skipped, not reused. */
export function mergeCounters(current: Counters, backup: Counters): Counters {
  return { nextQuote: Math.max(current.nextQuote, backup.nextQuote), nextInvoice: Math.max(current.nextInvoice, backup.nextInvoice) };
}

/** Takes the next number and returns the advanced counters. The old counters are not changed. */
export function takeQuoteNumber(counters: Counters): { readonly number: number; readonly counters: Counters } {
  return { number: counters.nextQuote, counters: { ...counters, nextQuote: counters.nextQuote + 1 } };
}

export function takeInvoiceNumber(counters: Counters, settings: Pick<Settings, 'invoicePrefix'>): {
  readonly number: number; readonly label: string; readonly counters: Counters;
} {
  const number = counters.nextInvoice;
  return { number, label: formatInvoiceLabel(settings.invoicePrefix, number), counters: { ...counters, nextInvoice: number + 1 } };
}
