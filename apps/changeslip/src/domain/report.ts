/**
 * HTML for the PDFs: a single change order slip, or the project ledger. Pure string building so it can
 * be tested in Node. Every interpolated value goes through {@link esc}.
 */
import { formatCurrency, formatQuantity, formatRatePercent, lineTotalMinor } from './money.ts';
import { buildLedger, deletedLabel, summarizeProject, totalsOf } from './ledger.ts';
import {
  METHOD_LABELS, REASON_LABELS, STATUS_LABELS, type ChangeOrder, type Project, type Settings, type Tombstone,
} from './types.ts';
import { formatCoNumber } from './workflow.ts';

export function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const multiline = (value: string): string => esc(value).replace(/\r?\n/g, '<br>');

const STYLE = `
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #24211A; margin: 36px; font-size: 13px; }
  h1 { font-family: 'Courier New', monospace; font-size: 26px; margin: 0; }
  h2 { font-size: 13px; letter-spacing: 1px; text-transform: uppercase; border-bottom: 2px solid #24211A; padding-bottom: 3px; margin: 22px 0 8px; }
  .biz { color: #5A5446; margin-bottom: 14px; }
  .stamp { display: inline-block; border: 2px solid #24211A; padding: 2px 8px; font-family: 'Courier New', monospace; font-weight: bold; letter-spacing: 2px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: start; font-size: 11px; text-transform: uppercase; color: #5A5446; border-bottom: 1px solid #24211A; padding: 4px 6px; }
  td { padding: 5px 6px; border-bottom: 1px solid #D3CAA8; vertical-align: top; }
  .n { text-align: end; font-family: 'Courier New', monospace; white-space: nowrap; }
  .total td { font-weight: bold; border-bottom: 2px solid #24211A; }
  .muted { color: #5A5446; }
  .note { margin-top: 24px; font-size: 11px; color: #5A5446; }
`;

function header(settings: Settings): string {
  const name = settings.businessName ? `<strong>${esc(settings.businessName)}</strong><br>` : '';
  return settings.businessName || settings.businessContact
    ? `<div class="biz">${name}${multiline(settings.businessContact)}</div>`
    : '';
}

function page(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;
}

function linesTable(co: ChangeOrder, project: Project): string {
  const money = (n: number) => esc(formatCurrency(n, project.currency));
  const rows = co.lines.map((l) => `<tr><td>${esc(l.description)}</td><td class="n">${formatQuantity(l.qtyHundredths)} ${esc(l.unit)}</td>`
    + `<td class="n">${money(l.unitPriceMinor)}</td><td class="n">${money(lineTotalMinor(l.qtyHundredths, l.unitPriceMinor))}</td></tr>`).join('');
  const t = totalsOf(co);
  const tax = co.taxBps > 0 ? `<tr><td colspan="3" class="n">Tax ${formatRatePercent(co.taxBps)}%</td><td class="n">${money(t.tax)}</td></tr>` : '';
  return `<table><tr><th>Description</th><th class="n">Quantity</th><th class="n">Unit price</th><th class="n">Line total</th></tr>${rows}`
    + `<tr><td colspan="3" class="n">Subtotal</td><td class="n">${money(t.subtotal)}</td></tr>${tax}`
    + `<tr class="total"><td colspan="3" class="n">${co.isCredit ? 'Credit (reduces the contract sum)' : 'Change order total'}</td><td class="n">${money(t.signed)}</td></tr></table>`;
}

function approvalBlock(co: ChangeOrder): string {
  const parts: string[] = [`<h2>Status</h2><p><span class="stamp">${STATUS_LABELS[co.status]}</span>`
    + `${co.sentOn ? ` &nbsp; Sent ${esc(co.sentOn)}` : ''}</p>`];
  if (co.approval) {
    const a = co.approval;
    parts.push(`<p><strong>Approval record</strong> <span class="muted">(not an electronic signature)</span><br>`
      + `${esc(a.approverName)}, ${esc(a.approvedOn)}, ${esc(METHOD_LABELS[a.method])}${a.note ? `<br>${multiline(a.note)}` : ''}</p>`);
  }
  if (co.rejection) parts.push(`<p><strong>Rejected</strong> ${esc(co.rejection.rejectedOn)}${co.rejection.note ? `<br>${multiline(co.rejection.note)}` : ''}</p>`);
  if (co.voided) parts.push(`<p><strong>Void</strong> ${esc(co.voided.voidedOn)}<br>${multiline(co.voided.reason)}</p>`);
  return parts.join('');
}

export function changeOrderHtml(co: ChangeOrder, project: Project, cos: readonly ChangeOrder[], settings: Settings): string {
  const s = summarizeProject(project, cos);
  const money = (n: number) => esc(formatCurrency(n, project.currency));
  const t = totalsOf(co);
  const ifApproved = co.status === 'draft' || co.status === 'sent'
    ? `<tr><td>Revised contract sum if this change order is approved</td><td class="n">${money(s.revisedMinor + t.signed)}</td></tr>` : '';
  return page(`${formatCoNumber(co.number)} ${co.title}`, `${header(settings)}
    <h1>${formatCoNumber(co.number)}</h1>
    <p><strong>${esc(co.title)}</strong></p>
    <p class="muted">${esc(project.name)}${project.client ? `, ${esc(project.client)}` : ''}${project.address ? `<br>${multiline(project.address)}` : ''}<br>
    Created ${esc(co.createdOn)} &nbsp; Reason: ${esc(REASON_LABELS[co.reason])} &nbsp; Time impact: ${co.timeImpactDays} day${co.timeImpactDays === 1 ? '' : 's'}</p>
    ${co.description ? `<h2>Description of the change</h2><p>${multiline(co.description)}</p>` : ''}
    <h2>Line items</h2>${linesTable(co, project)}
    <h2>Contract sum</h2>
    <table><tr><td>Original contract</td><td class="n">${money(s.originalMinor)}</td></tr>
    <tr><td>Approved changes to date</td><td class="n">${money(s.approvedMinor)}</td></tr>
    <tr class="total"><td>Revised contract sum (approved change orders only)</td><td class="n">${money(s.revisedMinor)}</td></tr>${ifApproved}</table>
    ${approvalBlock(co)}
    <p class="note">Prepared with ChangeSlip from details entered by the user. An approval record is a note of who agreed, when and how. It is not an electronic signature.</p>`);
}

export function ledgerHtml(project: Project, cos: readonly ChangeOrder[], tombstones: readonly Tombstone[], settings: Settings, today: string): string {
  const s = summarizeProject(project, cos);
  const money = (n: number) => esc(formatCurrency(n, project.currency));
  const rows = buildLedger(project, cos, tombstones).map((r) => r.kind === 'deleted'
    ? `<tr><td class="n">${formatCoNumber(r.number)}</td><td colspan="3" class="muted">${esc(deletedLabel(r.number))}</td><td class="n muted">${esc(r.tombstone.deletedOn)}</td></tr>`
    : `<tr><td class="n">${formatCoNumber(r.number)}</td><td>${esc(r.co.title)}</td><td>${STATUS_LABELS[r.co.status]}</td>`
      + `<td class="n">${r.counted ? money(r.signedMinor) : `<span class="muted">${money(r.signedMinor)}</span>`}</td><td class="n">${r.counted ? money(r.runningMinor) : ''}</td></tr>`).join('');
  return page(`${project.name} ledger`, `${header(settings)}
    <h1>${esc(project.name)}</h1>
    <p class="muted">${esc(project.client)} &nbsp; Ledger as of ${esc(today)}</p>
    <h2>Change order ledger</h2>
    <table><tr><th>No.</th><th>Title</th><th>Status</th><th class="n">Amount</th><th class="n">Revised sum</th></tr>
    <tr><td></td><td>Original contract</td><td></td><td></td><td class="n">${money(s.originalMinor)}</td></tr>${rows}
    <tr class="total"><td colspan="4" class="n">Revised contract sum (approved only)</td><td class="n">${money(s.revisedMinor)}</td></tr></table>
    <p>Pending (draft and sent): ${s.pendingCount} change order${s.pendingCount === 1 ? '' : 's'}, ${money(s.pendingMinor)}. Approved time impact: ${s.approvedDays} day${s.approvedDays === 1 ? '' : 's'}.</p>
    <p class="note">Only approved change orders change the revised sum. Greyed amounts are not counted. Prepared with ChangeSlip from details entered by the user.</p>`);
}
