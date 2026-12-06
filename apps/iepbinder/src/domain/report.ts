import { actionDisplay } from './actions.ts';
import { claimTotals, outstandingMinor, overReimbursedMinor } from './claims.ts';
import { formatCurrency } from './money.ts';
import {
  ACTION_LABELS, CLAIM_LABELS, MEETING_LABELS, ROLE_LABELS, type Child, type Claim, type Meeting,
} from './types.ts';

/** Escapes text for HTML. Every interpolated string in a report goes through this. */
export function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

const nl = (value: string): string => esc(value).replace(/\r?\n/g, '<br>');

const NOTE = 'Your notes. Not legal, educational or insurance advice.';

const STYLE = `body{font-family:Georgia,'Times New Roman',serif;color:#141826;margin:32px;font-size:13px}
h1{font-size:24px;margin:0 0 4px}h2{font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#464E63;margin:22px 0 6px}
table{width:100%;border-collapse:collapse;font-family:-apple-system,Helvetica,Arial,sans-serif}th,td{padding:6px 4px;border-bottom:1px solid #CCD2E0;text-align:start;vertical-align:top}
.n{text-align:end;font-variant-numeric:tabular-nums;white-space:nowrap}.total td{border-top:2px solid #141826;font-weight:700}
.muted{color:#464E63}`;

/** Text direction for a BCP 47 locale tag; defaults to left-to-right. */
export function directionFor(locale?: string): 'ltr' | 'rtl' {
  return /^(ar|he|fa|ur|ps|sd|ug|yi|dv)(-|_|$)/i.test(locale ?? '') ? 'rtl' : 'ltr';
}

function page(title: string, body: string, locale?: string): string {
  return `<html dir="${directionFor(locale)}"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}
<p class="muted">${esc(NOTE)}</p></body></html>`;
}

/** A one-page summary of one meeting: who was there, the notes and the action items. */
export function meetingHtml(m: Meeting, child: Child, today: string, locale?: string): string {
  const people = m.attendees.length > 0
    ? m.attendees.map((a) => `<li>${esc(ROLE_LABELS[a.role])}${a.name ? `: ${esc(a.name)}` : ''}</li>`).join('')
    : '<li class="muted">None listed</li>';
  const actions = m.actions.map((a) => `<tr><td>${esc(a.text)}${a.dropReason ? `<div class="muted">Dropped: ${esc(a.dropReason)}</div>` : ''}</td>
<td>${esc(ROLE_LABELS[a.ownerRole])}</td><td class="n">${esc(a.dueOn)}</td><td>${esc(ACTION_LABELS[actionDisplay(a, today)])}</td></tr>`).join('');
  const table = m.actions.length > 0
    ? `<table><tr><th>Action</th><th>Owner</th><th class="n">Due</th><th>Status</th></tr>${actions}</table>`
    : '<p class="muted">No action items.</p>';
  return page(`${MEETING_LABELS[m.type]} meeting ${m.date}`, `<h1>${esc(MEETING_LABELS[m.type])} meeting</h1>
<div class="muted">${esc(child.name)} &middot; ${esc(m.date)}</div>
<h2>Attendees</h2><ul>${people}</ul>
<h2>Notes</h2><div>${m.notes ? nl(m.notes) : '<span class="muted">No notes.</span>'}</div>
<h2>Action items</h2>${table}`, locale);
}

function claimRows(claims: readonly Claim[], currency: string): string {
  return claims.map((c) => {
    const over = overReimbursedMinor(c);
    return `<tr><td>${esc(c.serviceOn)}</td><td>${esc(c.provider)}<div class="muted">${esc(c.service)}</div></td>
<td class="n">${esc(formatCurrency(c.chargedMinor, currency))}</td><td class="n">${esc(formatCurrency(c.reimbursedMinor, currency))}</td>
<td class="n">${esc(formatCurrency(outstandingMinor(c), currency))}${over > 0 ? `<div class="muted">Paid ${esc(formatCurrency(over, currency))} over</div>` : ''}</td>
<td>${esc(CLAIM_LABELS[c.status])}</td></tr>`;
  }).join('');
}

/** A claims table for a service-date range with totals. Claims must already be filtered to the range and child. */
export function claimsHtml(claims: readonly Claim[], child: Child, currency: string, from: string, to: string, locale?: string): string {
  const t = claimTotals(claims);
  const total = (label: string, v: number): string => `<tr class="total"><td colspan="2">${esc(label)}</td><td class="n" colspan="4">${esc(formatCurrency(v, currency))}</td></tr>`;
  return page(`Claims ${from} to ${to}`, `<h1>Therapy claims</h1>
<div class="muted">${esc(child.name)} &middot; service dates ${esc(from)} to ${esc(to)} &middot; ${t.count} ${t.count === 1 ? 'claim' : 'claims'}</div>
<h2>Claims</h2>
<table><tr><th>Date</th><th>Provider and service</th><th class="n">Charged</th><th class="n">Reimbursed</th><th class="n">Outstanding</th><th>Status</th></tr>${claimRows(claims, currency)}</table>
<h2>Totals</h2><table>${total('Charged', t.chargedMinor)}${total('Reimbursed', t.reimbursedMinor)}${total('Outstanding on open claims', t.outstandingMinor)}</table>
<p class="muted">Amounts are the figures you entered. Closed claims are left out of the outstanding total.</p>`, locale);
}
