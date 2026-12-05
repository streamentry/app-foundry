import { invoiceStatus, balanceMinor, paidMinor } from './invoice.ts';
import type { Invoice, JobStatus, Payment, Quote } from './types.ts';

export interface HomeFigures {
  /** Open invoice balances. */
  readonly toCollectMinor: number;
  /** Deposits recorded on accepted quotes that are not invoiced yet. */
  readonly depositsHeldMinor: number;
  /** Invoices made in the current month, not counting void ones. */
  readonly invoicedThisMonthMinor: number;
}

export function homeFigures(quotes: readonly Quote[], invoices: readonly Invoice[], payments: readonly Payment[], today: string): HomeFigures {
  const month = today.slice(0, 7);
  const live = invoices.filter((i) => !i.voided);
  return {
    toCollectMinor: live.reduce((sum, i) => sum + Math.max(0, balanceMinor(i, payments)), 0),
    depositsHeldMinor: quotes.filter((q) => q.status === 'accepted').reduce((sum, q) => sum + paidMinor(payments, q.id), 0),
    invoicedThisMonthMinor: live.filter((i) => i.createdOn.startsWith(month)).reduce((sum, i) => sum + i.snapshot.totals.totalMinor, 0),
  };
}

/** The chip for a job: its quote status, or its invoice's state once invoiced. */
export function jobStatus(quote: Quote, invoice: Invoice | undefined, payments: readonly Payment[]): JobStatus {
  if (quote.status !== 'invoiced' || !invoice) return quote.status === 'invoiced' ? 'invoiced' : quote.status;
  const s = invoiceStatus(invoice, payments);
  if (s === 'paid') return 'paid';
  if (s === 'void') return 'void';
  return s === 'partly' ? 'partly' : 'invoiced';
}

/** Newest quote number first. */
export function sortedJobs(quotes: readonly Quote[]): readonly Quote[] {
  return [...quotes].sort((a, b) => b.number - a.number);
}
