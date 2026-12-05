import { addDays } from './dates.ts';
import { lineFormula } from './estimate.ts';
import { UNIT_NAMES, type Settings } from './model.ts';
import { pitchLabel, slopeFactor, slopedAreaCs } from './roof.ts';
import type { JobSummary } from './summary.ts';
import { formatCenti, formatLength, formatMoney, formatPercent, formatRun } from './units.ts';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CSS = `
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #1E2A33; margin: 32px; font-size: 12px; }
  h1 { font-family: Georgia, 'Times New Roman', serif; font-size: 26px; margin: 0 0 4px; }
  h2 { font-family: Georgia, 'Times New Roman', serif; font-size: 15px; margin: 22px 0 6px; border-bottom: 2px solid #1E2A33; padding-bottom: 3px; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #4E5A63; border-bottom: 1px solid #1E2A33; padding: 4px 6px; }
  td { padding: 5px 6px; border-bottom: 1px solid #CDC4B3; vertical-align: top; }
  .n { text-align: right; white-space: nowrap; }
  .muted { color: #4E5A63; }
  .sum td { border-bottom: none; }
  .total td { border-top: 3px double #1E2A33; font-size: 15px; font-weight: 700; }
  .foot { margin-top: 26px; font-size: 11px; color: #4E5A63; border-top: 1px solid #CDC4B3; padding-top: 8px; }
`;

function row(cells: readonly string[], numericFrom = 99): string {
  return `<tr>${cells.map((c, i) => `<td class="${i >= numericFrom ? 'n' : ''}">${c}</td>`).join('')}</tr>`;
}

function measurements(s: JobSummary, locale?: string): string {
  const { job, roof } = s;
  const planes = s.planes.length
    ? s.planes.map((p) => row([
      escapeHtml(p.name), `${escapeHtml(formatLength(p.lengthT, job.units, locale))} × ${escapeHtml(formatLength(p.widthT, job.units, locale))}`,
      escapeHtml(pitchLabel(p.rise)), slopeFactor(p.rise).toFixed(4), `${formatCenti(slopedAreaCs(p), locale)} sq ft`,
    ], 3)).join('')
    : row(['No roof planes entered', '', '', '', ''], 3);
  const facts: readonly (readonly [string, string])[] = [
    ['Sloped area', `${formatCenti(roof.areaCs, locale)} sq ft`],
    ['Squares', formatCenti(roof.squaresCenti, locale)],
    [`Squares with ${formatPercent(job.wasteBp, locale)} waste`, formatCenti(roof.squaresWasteCenti, locale)],
    [`Bundles at ${job.bundlesTenths / 10} per square`, String(roof.bundles)],
    ['Starter (eaves + rakes)', formatRun(roof.linear.starterT, job.units, locale)],
    ['Ridge cap (ridges + hips)', formatRun(roof.linear.ridgeCapT, job.units, locale)],
    ['Valleys', formatRun(roof.linear.valleysT, job.units, locale)],
  ];
  return `<h2>Measurements</h2>
  <table><tr><th>Plane</th><th>Footprint</th><th>Pitch</th><th class="n">Slope factor</th><th class="n">Sloped area</th></tr>${planes}</table>
  <table class="sum" style="margin-top:8px">${facts.map(([k, v]) => row([escapeHtml(k), escapeHtml(v)], 1)).join('')}</table>`;
}

function lines(s: JobSummary, settings: Settings, locale?: string): string {
  const sym = settings.currency;
  const body = s.estimate.lines.length
    ? s.estimate.lines.map((r) => row([
      escapeHtml(r.line.name) + (r.unpriced ? ' <span class="muted">(price to be confirmed)</span>' : ''),
      `${escapeHtml(formatCenti(r.qtyCenti, locale))} <span class="muted">${escapeHtml(UNIT_NAMES[r.line.unit])}</span>`,
      r.line.unitPriceCents === null ? '' : escapeHtml(formatMoney(r.line.unitPriceCents, sym, locale)),
      r.unpriced ? '' : escapeHtml(formatMoney(r.amountCents, sym, locale)),
    ], 2)).join('')
    : row(['No priced items yet', '', '', ''], 2);
  const e = s.estimate;
  return `<h2>Estimate</h2>
  <table><tr><th>Item</th><th>Quantity</th><th class="n">Unit price</th><th class="n">Amount</th></tr>${body}</table>
  <table class="sum" style="margin-top:6px">
    ${row(['Subtotal', escapeHtml(formatMoney(e.subtotalCents, sym, locale))], 1)}
    ${row([`Tax (${escapeHtml(formatPercent(s.job.taxBp, locale))})`, escapeHtml(formatMoney(e.taxCents, sym, locale))], 1)}
    <tr class="total"><td>Total</td><td class="n">${escapeHtml(formatMoney(e.totalCents, sym, locale))}</td></tr>
  </table>`;
}

/** The client estimate as a self-contained HTML document. Every interpolated string is escaped. */
export function estimateHtml(s: JobSummary, settings: Settings, locale?: string): string {
  const { job } = s;
  const until = addDays(job.date, job.validDays);
  const business = [settings.businessName, settings.businessContact].filter(Boolean).map(escapeHtml).join('<br/>');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Roofing estimate</title><style>${CSS}</style></head><body>
  <h1>Roofing estimate</h1>
  <p class="muted">${business}</p>
  <table class="sum">
    ${row(['Client', escapeHtml(job.client)], 1)}
    ${job.address ? row(['Address', escapeHtml(job.address)], 1) : ''}
    ${row(['Date', escapeHtml(job.date)], 1)}
    ${row(['Valid until', `${escapeHtml(until)} (${job.validDays} days)`], 1)}
  </table>
  ${measurements(s, locale)}
  ${lines(s, settings, locale)}
  ${job.notes ? `<h2>Notes</h2><p>${escapeHtml(job.notes).replace(/\n/g, '<br/>')}</p>` : ''}
  <p class="foot">Estimate, not an invoice. Quantities come from the measurements listed above, as entered by the contractor, and the price is valid for ${job.validDays} days from ${escapeHtml(job.date)}. Final quantities and price may change if site conditions differ.</p>
  </body></html>`;
}

export { lineFormula };
