/**
 * HTML for the PDF quote and the text summary. Pure string building so it can be tested in Node.
 * Every interpolated value goes through {@link esc}.
 */
import type { DecimalSep } from './decimalInput.ts';
import { areaText, lengthText } from './explain.ts';
import { roomFigures } from './measure.ts';
import { formatCurrency, formatRatePercent } from './money.ts';
import { formatMinutes } from './numbers.ts';
import { paintPricing, quotePaintableH, quoteTotals, roomPricing } from './pricing.ts';
import { METHOD_LABELS, STATUS_LABELS, SURFACE_LABELS, type Quote, type Room, type Settings } from './types.ts';
import { quoteLabel } from './workflow.ts';

export function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const multiline = (value: string): string => esc(value).replace(/\r?\n/g, '<br>');

const STYLE = `
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #1B1A17; margin: 36px; font-size: 13px; }
  h1 { font-size: 26px; margin: 0; letter-spacing: -0.3px; }
  h2 { font-size: 11px; letter-spacing: 1.4px; text-transform: uppercase; border-bottom: 2px solid #1F5F7A; padding-bottom: 3px; margin: 22px 0 8px; color: #1F5F7A; }
  .biz { color: #57534A; margin-bottom: 14px; }
  .stamp { display: inline-block; border: 2px solid #1B1A17; padding: 2px 8px; font-weight: bold; letter-spacing: 2px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: start; font-size: 11px; text-transform: uppercase; color: #57534A; border-bottom: 1px solid #1B1A17; padding: 4px 6px; }
  td { padding: 5px 6px; border-bottom: 1px solid #D8D3C6; vertical-align: top; }
  .n { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .room td { font-weight: bold; background: #F4F1EA; }
  .total td { font-weight: bold; border-bottom: 2px solid #1B1A17; }
  .muted { color: #57534A; }
  .note { margin-top: 24px; font-size: 11px; color: #57534A; }
`;

function page(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;
}

function header(settings: Settings): string {
  const lines = [settings.businessPhone, settings.businessAddress].filter(Boolean).map(multiline).join('<br>');
  const name = settings.businessName ? `<strong>${esc(settings.businessName)}</strong>${lines ? '<br>' : ''}` : '';
  return name || lines ? `<div class="biz">${name}${lines}</div>` : '';
}

function roomRows(room: Room, quote: Quote): string {
  const f = roomFigures(room);
  const p = roomPricing(room, quote);
  const m = (n: number) => esc(formatCurrency(n, quote.currency));
  const dims = `${lengthText(room.lengthH, quote.unit)} x ${lengthText(room.widthH, quote.unit)} x ${lengthText(room.heightH, quote.unit)}`;
  const head = `<tr class="room"><td>${esc(room.name)} <span class="muted">${esc(dims)}</span></td><td class="n">${esc(areaText(f.paintableH, quote.unit))}</td><td class="n">${m(p.total)}</td></tr>`;
  if (quote.laborMode) {
    return `${head}<tr><td colspan="2" class="muted">Labor ${esc(formatMinutes(room.laborMinutes))} hours at ${m(quote.hourlyRateMinor)} per hour</td><td class="n">${m(p.labor)}</td></tr>`;
  }
  const line = (label: string, detail: string, amount: number) => `<tr><td class="muted">${esc(label)}</td><td class="n muted">${esc(detail)}</td><td class="n">${m(amount)}</td></tr>`;
  const s = room.surfaces;
  const rows: string[] = [];
  if (s.walls.on) rows.push(line(`${SURFACE_LABELS.walls}, ${s.walls.coats} coats`, areaText(f.netWallsH, quote.unit), p.walls));
  if (s.ceiling.on) rows.push(line(`${SURFACE_LABELS.ceiling}, ${s.ceiling.coats} coats`, areaText(f.ceilingH, quote.unit), p.ceiling));
  if (s.trim.on) rows.push(line(`${SURFACE_LABELS.trim}, ${s.trim.coats} coats`, lengthText(f.trimLengthH, quote.unit), p.trim));
  if (s.doors.on) rows.push(line(`${SURFACE_LABELS.doors}, ${s.doors.coats} coats`, String(room.doorCount), p.doors));
  if (s.windows.on) rows.push(line(`${SURFACE_LABELS.windows}, ${s.windows.coats} coats`, String(room.windowCount), p.windows));
  return head + rows.join('');
}

function totalsRows(quote: Quote, sep: DecimalSep): string {
  const t = quoteTotals(quote);
  const paint = paintPricing(quote);
  const m = (n: number) => esc(formatCurrency(n, quote.currency));
  const row = (label: string, amount: string) => `<tr><td colspan="2" class="n">${esc(label)}</td><td class="n">${amount}</td></tr>`;
  const parts = [row('Rooms', m(t.roomsMinor))];
  if (quote.paint.coverageHundredths > 0) parts.push(row(`Paint, ${paint.containers} containers`, m(t.materialsMinor)));
  if (t.discountMinor > 0) parts.push(row('Discount', `-${m(t.discountMinor)}`));
  if (quote.taxBps > 0) parts.push(row(`Tax ${formatRatePercent(quote.taxBps, sep)}%`, m(t.taxMinor)));
  parts.push(`<tr class="total"><td colspan="2" class="n">Total</td><td class="n">${m(t.totalMinor)}</td></tr>`);
  return parts.join('');
}

function statusBlock(q: Quote): string {
  const parts = [`<h2>Status</h2><p><span class="stamp">${STATUS_LABELS[q.status]}</span>${q.sentOn ? ` &nbsp; Sent ${esc(q.sentOn)}` : ''}</p>`];
  if (q.acceptance) {
    const a = q.acceptance;
    parts.push(`<p><strong>Acceptance record</strong> <span class="muted">(not an electronic signature)</span><br>${esc(a.name)}, ${esc(a.acceptedOn)}, ${esc(METHOD_LABELS[a.method])}${a.note ? `<br>${multiline(a.note)}` : ''}</p>`);
  }
  if (q.decline) parts.push(`<p><strong>Declined</strong> ${esc(q.decline.declinedOn)}${q.decline.note ? `<br>${multiline(q.decline.note)}` : ''}</p>`);
  if (q.voided) parts.push(`<p><strong>Void</strong> ${esc(q.voided.voidedOn)}<br>${multiline(q.voided.reason)}</p>`);
  return parts.join('');
}

export function quoteHtml(quote: Quote, settings: Settings, sep: DecimalSep = '.'): string {
  const label = quoteLabel(quote);
  const rooms = quote.rooms.length
    ? `<table><tr><th>Room</th><th class="n">Paintable area</th><th class="n">Price</th></tr>${quote.rooms.map((r) => roomRows(r, quote)).join('')}${totalsRows(quote, sep)}</table>`
    : '<p class="muted">No rooms.</p>';
  const paint = paintPricing(quote);
  const material = quote.paint.coverageHundredths > 0
    ? `<h2>Paint</h2><p>${esc(areaText(paint.coatAreaH, quote.unit))} of coats at ${esc(areaText(quote.paint.coverageHundredths, quote.unit))} per container: ${paint.containers} containers at ${esc(formatCurrency(quote.paint.containerPriceMinor, quote.currency))} each.</p>` : '';
  return page(`${label} ${quote.customerName}`, `${header(settings)}
    <h1>Quote ${esc(label)}</h1>
    <p><strong>${esc(quote.customerName)}</strong>${quote.phone ? ` &nbsp; ${esc(quote.phone)}` : ''}${quote.address ? `<br>${multiline(quote.address)}` : ''}<br>
    <span class="muted">Created ${esc(quote.createdOn)}. Total paintable area ${esc(areaText(quotePaintableH(quote), quote.unit))}.</span></p>
    <h2>Rooms</h2>${rooms}${material}
    ${settings.terms ? `<h2>Terms</h2><p>${multiline(settings.terms)}</p>` : ''}
    ${statusBlock(quote)}
    <p class="note">Prepared with PaintBid from measurements and prices entered by the painter. An acceptance record notes who agreed, when and how; it is not an electronic signature.</p>`);
}

/** Plain text for an `sms:` message: the customer, the rooms and the total. */
export function quoteSummaryText(quote: Quote, settings: Settings): string {
  const t = quoteTotals(quote);
  const m = (n: number) => formatCurrency(n, quote.currency);
  const lines = [
    `${settings.businessName ? `${settings.businessName}: ` : ''}Quote ${quoteLabel(quote)} for ${quote.customerName}`,
    ...quote.rooms.map((r) => `${r.name}: ${m(roomPricing(r, quote).total)}`),
  ];
  if (quote.paint.coverageHundredths > 0) lines.push(`Paint: ${m(t.materialsMinor)}`);
  if (t.discountMinor > 0) lines.push(`Discount: -${m(t.discountMinor)}`);
  if (quote.taxBps > 0) lines.push(`Tax: ${m(t.taxMinor)}`);
  lines.push(`Total: ${m(t.totalMinor)}`);
  return lines.join('\n');
}
