import { mismatchMinor, mismatchView } from './bill.ts';
import { formatCurrency } from './money.ts';
import { OUTCOME_LABELS, PAY_LABELS, STATE_LABELS, type Bill, type Statement } from './types.ts';

/** Escapes text for HTML. Every interpolated string in a report goes through this. */
export function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

const nl = (value: string): string => esc(value).replace(/\r?\n/g, '<br>');

const STYLE = `body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#1C1620;margin:32px;font-size:13px}
h1{font-size:22px;margin:0}h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#574D5F;margin:22px 0 6px}
table{width:100%;border-collapse:collapse}th,td{padding:6px 4px;border-bottom:1px solid #D8D0DE;text-align:left;vertical-align:top}
.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.muted{color:#574D5F}.box{border:1px solid #D8D0DE;padding:8px 10px;margin-top:6px}`;

function statementBlock(b: Bill, s: Statement | null, currency: string): string {
  if (!s) return '<h2>Statement</h2><div class="muted">No statement entered yet.</div>';
  const money = (v: number): string => esc(formatCurrency(v, currency));
  const diff = mismatchMinor(b.askedMinor, s);
  const view = diff === null ? null : mismatchView(diff, currency);
  const row = (label: string, v: number): string => `<tr><td>${esc(label)}</td><td class="n">${money(v)}</td></tr>`;
  return `<h2>Statement (typed in by the family)</h2><table>${row('Billed', s.billedMinor)}${row('Plan allowed', s.allowedMinor)}
${row('Plan paid', s.planPaidMinor)}${row('Your share', s.shareMinor)}</table>
${view ? `<div class="box"><strong>${esc(view.text)}</strong><div class="muted">${esc(`${formatCurrency(b.askedMinor, currency)} asked minus ${formatCurrency(s.shareMinor, currency)} share`)}</div></div>` : ''}`;
}

function stepsBlock(b: Bill): string {
  if (b.steps.length === 0) return '';
  const rows = b.steps.map((s) => `<tr><td>${s.done ? 'Done' : 'To do'}</td><td>${esc(s.title)}</td></tr>`).join('');
  return `<h2>Appeal checklist</h2><table>${rows}</table>${b.appealBy ? `<div class="muted">Appeal-by date set by the family: ${esc(b.appealBy)}</div>` : ''}`;
}

function historyBlock(b: Bill): string {
  const rows = b.events.map((e) => `<tr><td class="n">${esc(e.on)}</td><td>${nl(e.text)}</td></tr>`).join('');
  return `<h2>History</h2><table>${rows}</table>`;
}

/** The one-page bill summary: the bill, the typed statement, the history and the checklist. */
export function billHtml(bill: Bill, recipientName: string, currency: string): string {
  const money = (v: number): string => esc(formatCurrency(v, currency));
  const payment = bill.payment
    ? `<h2>Payment record</h2><div class="box">${esc(bill.payment.date)} &middot; ${money(bill.payment.amountMinor)} &middot; ${esc(PAY_LABELS[bill.payment.method])}${bill.payment.note ? `<br>${nl(bill.payment.note)}` : ''}<div class="muted">A note of a payment made elsewhere. CareLedger moves no money.</div></div>` : '';
  const outcome = bill.outcome ? `<div>Appeal outcome: <strong>${esc(OUTCOME_LABELS[bill.outcome])}</strong></div>` : '';
  const voided = bill.voided ? `<div class="box">Void on ${esc(bill.voided.on)}: ${nl(bill.voided.reason)}</div>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${STYLE}</style></head><body>
<h1>${esc(bill.provider)}</h1>
<div class="muted">${recipientName ? `For ${esc(recipientName)} &middot; ` : ''}${esc(STATE_LABELS[bill.state])}</div>
<h2>Bill</h2><table><tr><td>Service date</td><td class="n">${esc(bill.serviceDate)}</td></tr><tr><td>Received</td><td class="n">${esc(bill.receivedDate)}</td></tr>
<tr><td>Billed</td><td class="n">${money(bill.billedMinor)}</td></tr><tr><td>Bill asks for</td><td class="n">${money(bill.askedMinor)}</td></tr>
${bill.dueDate ? `<tr><td>Due (date set by the family)</td><td class="n">${esc(bill.dueDate)}</td></tr>` : ''}</table>
${outcome}${voided}${statementBlock(bill, bill.statement, currency)}${payment}${stepsBlock(bill)}${historyBlock(bill)}
<div class="muted" style="margin-top:24px">Records typed in by the family. Not medical, billing or legal advice.</div></body></html>`;
}
