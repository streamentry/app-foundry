import { balanceMinor, invoiceStatus } from './invoice.ts';
import { formatCurrency, formatQuantity, formatRatePercent } from './money.ts';
import { formatQuoteLabel } from './numbers.ts';
import { lineAmount, taxFormula } from './totals.ts';
import { quoteTotals } from './quote.ts';
import {
  ACCEPT_LABELS, INVOICE_STATUS_LABELS, KIND_LABELS, PAY_KIND_LABELS, PAY_LABELS, type Acceptance, type Customer, type Invoice, type Line,
  type Payment, type Quote, type Settings, type Totals,
} from './types.ts';

/** Escapes text for HTML. Every interpolated string in a report goes through this. */
export function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

const nl = (value: string): string => esc(value).replace(/\r?\n/g, '<br>');

const STYLE = `body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#14181C;margin:32px;font-size:13px}
h1{font-size:22px;margin:0}h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#4C555D;margin:22px 0 6px}
table{width:100%;border-collapse:collapse}th,td{padding:6px 4px;border-bottom:1px solid #D5D9DC;text-align:left;vertical-align:top}
.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.total td{border-top:2px solid #14181C;font-size:16px;font-weight:700}
.muted{color:#4C555D}.box{border:1px solid #D5D9DC;padding:8px 10px;margin-top:6px}`;

interface PartyBlock {
  readonly businessName: string; readonly businessPhone: string; readonly businessAddress: string;
  readonly customerName: string; readonly customerPhone: string; readonly customerEmail: string; readonly customerAddress: string;
  readonly jobAddress: string; readonly title: string;
}

function header(title: string, label: string, date: string, p: PartyBlock): string {
  const lines = [p.businessPhone, p.businessAddress].filter(Boolean).map(nl).join('<br>');
  const cust = [p.customerPhone, p.customerEmail, p.customerAddress].filter(Boolean).map(nl).join('<br>');
  return `<h1>${esc(p.businessName || 'CabQuote')}</h1><div class="muted">${lines}</div>
<h2>${esc(title)} ${esc(label)}</h2><div>${esc(date)}${p.title ? ` &middot; ${esc(p.title)}` : ''}</div>
<h2>Customer</h2><div><strong>${esc(p.customerName)}</strong><br>${cust}</div>
${p.jobAddress ? `<h2>Job address</h2><div>${nl(p.jobAddress)}</div>` : ''}`;
}

function lineRows(lines: readonly Line[], currency: string): string {
  const rows = lines.map((l) => `<tr><td>${esc(l.description)}<div class="muted">${esc(KIND_LABELS[l.kind])}</div></td>
<td class="n">${esc(formatQuantity(l.qtyHundredths))} ${esc(l.unit)}</td><td class="n">${esc(formatCurrency(l.unitPriceMinor, currency))}</td>
<td class="n">${esc(formatCurrency(lineAmount(l), currency))}</td></tr>`).join('');
  return `<table><tr><th>Item</th><th class="n">Qty</th><th class="n">Unit price</th><th class="n">Amount</th></tr>${rows}</table>`;
}

function totalRows(t: Totals, taxBps: number, currency: string): string {
  const row = (name: string, v: number, cls = '') => `<tr class="${cls}"><td colspan="3" class="n">${esc(name)}</td><td class="n">${esc(formatCurrency(v, currency))}</td></tr>`;
  const discount = t.discountMinor > 0 ? row('Discount', -t.discountMinor) : '';
  const tax = taxBps > 0 ? row(`Tax ${formatRatePercent(taxBps)}%`, t.taxMinor) : '';
  return `<table>${row('Subtotal', t.subtotalMinor)}${discount}${tax}${row('Total', t.totalMinor, 'total')}</table>
${taxBps > 0 ? `<div class="muted">${esc(taxFormula(t, taxBps))}. Tax rate entered by the business.</div>` : ''}`;
}

function acceptanceBlock(a: Acceptance): string {
  return `<h2>Acceptance record</h2><div class="box">${esc(a.name)} &middot; ${esc(a.date)} &middot; ${esc(ACCEPT_LABELS[a.method])}
${a.note ? `<br>${nl(a.note)}` : ''}<div class="muted">A note of what the customer told the business. Not an electronic signature.</div></div>`;
}

function footer(notes: string, terms: string): string {
  return `${notes ? `<h2>Notes</h2><div>${nl(notes)}</div>` : ''}${terms ? `<h2>Terms</h2><div>${nl(terms)}</div>` : ''}`;
}

const page = (body: string): string => `<!doctype html><html><head><meta charset="utf-8"><style>${STYLE}</style></head><body>${body}</body></html>`;

export function quoteHtml(q: Quote, customer: Customer, s: Settings): string {
  const party: PartyBlock = {
    businessName: s.businessName, businessPhone: s.phone, businessAddress: s.address, customerName: customer.name, customerPhone: customer.phone,
    customerEmail: customer.email, customerAddress: customer.address, jobAddress: q.jobAddress, title: q.title,
  };
  return page(`${header('Quote', formatQuoteLabel(q.number), q.sentOn ?? q.createdOn, party)}<h2>Work</h2>${lineRows(q.lines, s.currency)}
${totalRows(quoteTotals(q), q.taxBps, s.currency)}${q.acceptance ? acceptanceBlock(q.acceptance) : ''}${footer(q.notes, s.terms)}`);
}

function paymentRows(payments: readonly Payment[], currency: string): string {
  if (payments.length === 0) return '';
  const rows = payments.map((p) => `<tr><td>${esc(p.date)}</td><td>${esc(PAY_KIND_LABELS[p.kind])} &middot; ${esc(PAY_LABELS[p.method])}${p.note ? ` &middot; ${esc(p.note)}` : ''}</td>
<td class="n">${esc(formatCurrency(-p.amountMinor, currency))}</td></tr>`).join('');
  return `<h2>Deposits and payments recorded</h2><table>${rows}</table>`;
}

/** The invoice is printed from its frozen snapshot, so it matches what was issued even if settings or prices change later. */
export function invoiceHtml(inv: Invoice, payments: readonly Payment[]): string {
  const s = inv.snapshot;
  const mine = payments.filter((p) => p.quoteId === inv.quoteId);
  const status = INVOICE_STATUS_LABELS[invoiceStatus(inv, payments)];
  const party: PartyBlock = {
    businessName: s.businessName, businessPhone: s.businessPhone, businessAddress: s.businessAddress, customerName: s.customerName,
    customerPhone: s.customerPhone, customerEmail: s.customerEmail, customerAddress: s.customerAddress, jobAddress: s.jobAddress, title: s.title,
  };
  const balance = inv.voided ? 0 : balanceMinor(inv, payments);
  return page(`${header('Invoice', inv.label, inv.createdOn, party)}<div class="muted">From quote ${esc(s.quoteLabel)}</div>
<h2>Work</h2>${lineRows(s.lines, s.currency)}${totalRows(s.totals, s.taxBps, s.currency)}${paymentRows(mine, s.currency)}
<h2>Balance</h2><div><strong>${esc(formatCurrency(balance, s.currency))}</strong> &middot; ${esc(status)}</div>
${inv.voided ? `<div class="box">Void on ${esc(inv.voided.on)}: ${nl(inv.voided.reason)}</div>` : ''}
${acceptanceBlock(s.acceptance)}${footer(s.notes, s.terms)}`);
}

/** Plain text for a text message: number, job, total. No invoice or payment wording. */
export function quoteSmsText(q: Quote, customer: Customer, s: Settings): string {
  const t = quoteTotals(q);
  const from = s.businessName ? ` from ${s.businessName}` : '';
  const job = q.title ? ` for ${q.title}` : '';
  return `Hi ${customer.name}, quote ${formatQuoteLabel(q.number)}${from}${job}: total ${formatCurrency(t.totalMinor, s.currency)}. Reply to accept or ask for changes.`;
}
