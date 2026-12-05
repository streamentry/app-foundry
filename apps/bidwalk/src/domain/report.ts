/**
 * HTML for the PDFs: the bid, and the selections sheet. Pure string building so it can be tested in Node.
 * Every interpolated value goes through {@link esc}.
 */
import { formatCurrency, formatQuantity, formatRatePercent } from './money.ts';
import { allowanceLabel, allowanceSummary, lineAllowanceLabel, lineTotal, roomSubtotal, summarizeBid } from './totals.ts';
import { CATEGORY_LABELS, METHOD_LABELS, STATUS_LABELS, type Bid, type Settings } from './types.ts';
import { formatBidNumber } from './workflow.ts';

export function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const multiline = (value: string): string => esc(value).replace(/\r?\n/g, '<br>');

const STYLE = `
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #172018; margin: 36px; font-size: 13px; }
  h1 { font-family: Georgia, serif; font-size: 28px; margin: 0 0 4px; }
  h2 { font-family: Georgia, serif; font-size: 17px; border-bottom: 2px solid #2D6A4F; padding-bottom: 3px; margin: 24px 0 8px; }
  .biz { color: #4A5648; margin-bottom: 14px; }
  .stamp { display: inline-block; border: 2px solid #2D6A4F; color: #2D6A4F; padding: 2px 8px; font-weight: bold; letter-spacing: 2px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: start; font-size: 11px; text-transform: uppercase; color: #4A5648; border-bottom: 1px solid #172018; padding: 4px 6px; }
  td { padding: 5px 6px; border-bottom: 1px solid #CBD3C4; vertical-align: top; }
  .n { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .total td { font-weight: bold; border-bottom: 2px solid #172018; }
  .muted { color: #4A5648; }
  .over { color: #AE2328; font-weight: bold; }
  .note { margin-top: 24px; font-size: 11px; color: #4A5648; }
`;

function header(settings: Settings): string {
  const name = settings.businessName ? `<strong>${esc(settings.businessName)}</strong><br>` : '';
  return settings.businessName || settings.businessContact ? `<div class="biz">${name}${multiline(settings.businessContact)}</div>` : '';
}

function page(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;
}

function identity(bid: Bid): string {
  return `<h1>${esc(bid.title)}</h1><p class="muted">${formatBidNumber(bid.number)} &nbsp; ${esc(bid.client)}`
    + `${bid.address ? `<br>${multiline(bid.address)}` : ''}<br>Created ${esc(bid.createdOn)} &nbsp; <span class="stamp">${STATUS_LABELS[bid.status]}</span></p>`;
}

function roomTable(bid: Bid, roomIndex: number): string {
  const room = bid.rooms[roomIndex];
  if (!room) return '';
  const money = (n: number) => esc(formatCurrency(n, bid.currency));
  const rows = room.lines.map((l) => `<tr><td>${esc(l.description)}<br><span class="muted">${esc(CATEGORY_LABELS[l.category])}`
    + `${l.allowanceMinor !== null ? ` &middot; allowance ${money(l.allowanceMinor)}` : ''}</span></td>`
    + `<td class="n">${formatQuantity(l.qtyHundredths)} ${esc(l.unit)}</td><td class="n">${money(l.unitCostMinor)}</td><td class="n">${money(lineTotal(l))}</td></tr>`).join('');
  return `<h2>${esc(room.name)}</h2><table><tr><th>Line</th><th class="n">Quantity</th><th class="n">Unit cost</th><th class="n">Line total</th></tr>${rows}`
    + `<tr class="total"><td colspan="3" class="n">${esc(room.name)} subtotal</td><td class="n">${money(roomSubtotal(room))}</td></tr></table>`;
}

function totalsTable(bid: Bid): string {
  const money = (n: number) => esc(formatCurrency(n, bid.currency));
  const t = summarizeBid(bid).totals;
  const rate = (label: string, bps: number) => `${label} ${formatRatePercent(bps)}%`;
  const rows = t.figures.map((f) => {
    const label = f.label === 'Markup' ? rate('Markup', bid.markupBps) : f.label === 'Contingency' ? rate('Contingency', bid.contingencyBps)
      : f.label === 'Tax' ? rate('Tax', bid.taxBps) : f.label;
    return `<tr${f.label === 'Total' ? ' class="total"' : ''}><td>${esc(label)}</td><td class="n">${money(f.amountMinor)}</td></tr>`;
  }).join('');
  return `<h2>Totals</h2><table>${rows}</table>`;
}

function acceptanceBlock(bid: Bid): string {
  const parts: string[] = [];
  if (bid.presentedOn) parts.push(`<p>Presented ${esc(bid.presentedOn)}</p>`);
  if (bid.acceptance) {
    const a = bid.acceptance;
    parts.push(`<p><strong>Acceptance record</strong> <span class="muted">(not an electronic signature)</span><br>`
      + `${esc(a.name)}, ${esc(a.acceptedOn)}, ${esc(METHOD_LABELS[a.method])}${a.note ? `<br>${multiline(a.note)}` : ''}</p>`);
  }
  if (bid.declined) parts.push(`<p><strong>Declined</strong> ${esc(bid.declined.declinedOn)}${bid.declined.note ? `<br>${multiline(bid.declined.note)}` : ''}</p>`);
  if (bid.voided) parts.push(`<p><strong>Void</strong> ${esc(bid.voided.voidedOn)}<br>${multiline(bid.voided.reason)}</p>`);
  return parts.join('');
}

export function bidHtml(bid: Bid, settings: Settings): string {
  const rooms = bid.rooms.map((_, i) => roomTable(bid, i)).join('') || '<p class="muted">No rooms yet.</p>';
  return page(`${formatBidNumber(bid.number)} ${bid.title}`, `${header(settings)}${identity(bid)}${rooms}${totalsTable(bid)}
    ${bid.notes ? `<h2>Notes</h2><p>${multiline(bid.notes)}</p>` : ''}${acceptanceBlock(bid)}
    <p class="note">Prepared with BidWalk from details entered by the user. Rates are the user's own. An acceptance record is a note of who agreed, when and how. It is not an electronic signature.</p>`);
}

export function selectionsHtml(bid: Bid, settings: Settings): string {
  const money = (n: number) => esc(formatCurrency(n, bid.currency));
  const blocks = bid.rooms.flatMap((room) => {
    const lines = room.lines.filter((l) => l.allowanceMinor !== null);
    if (lines.length === 0) return [];
    const rows = lines.map((l) => {
      const label = esc(lineAllowanceLabel(l, bid.currency));
      const over = l.selection && l.allowanceMinor !== null && l.selection.actualMinor > l.allowanceMinor;
      return `<tr><td>${esc(l.description)}</td><td class="n">${money(l.allowanceMinor ?? 0)}</td>`
        + `<td>${l.selection ? `${esc(l.selection.item)}<br><span class="muted">${esc(l.selection.selectedOn)}</span>` : '<span class="muted">Not chosen yet</span>'}</td>`
        + `<td class="n">${l.selection ? money(l.selection.actualMinor) : ''}</td><td class="${over ? 'over' : 'muted'}">${label}</td></tr>`;
    }).join('');
    const s = allowanceSummary(lines);
    return [`<h2>${esc(room.name)}</h2><table><tr><th>Allowance item</th><th class="n">Allowance</th><th>Chosen</th><th class="n">Actual</th><th>Status</th></tr>${rows}`
      + `<tr class="total"><td colspan="5">${esc(allowanceLabel(s, bid.currency))}</td></tr></table>`];
  });
  const overall = allowanceSummary(bid.rooms.flatMap((r) => r.lines));
  return page(`${formatBidNumber(bid.number)} selections`, `${header(settings)}${identity(bid)}
    <h2>Selections against allowances</h2>
    ${blocks.join('') || '<p class="muted">No allowance lines on this bid.</p>'}
    <p><strong>${esc(allowanceLabel(overall, bid.currency))}</strong></p>
    <p class="note">Amounts over an allowance are shown for the record. They are not included in the bid total. Prepared with BidWalk from details entered by the user.</p>`);
}
