/**
 * HTML for the PDFs: the inspection report and the estimate. Pure string building so it can be tested in Node.
 * Every interpolated value goes through {@link esc}.
 */
import { formatNumber, vehicleLabel, vehicleTag } from './inspection.ts';
import { estimateTotals, lineFormula, lineTotalMinor, type Totals } from './lines.ts';
import { formatCurrency, formatRatePercent } from './money.ts';
import {
  DECISION_WORDS, GRADE_WORDS, KIND_LABELS, METHOD_LABELS, type EstimateLine, type Inspection, type Item, type Settings,
} from './types.ts';
import { vinWarning } from './vin.ts';

export function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const multiline = (value: string): string => esc(value).replace(/\r?\n/g, '<br>');

const STYLE = `
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #12161C; margin: 36px; font-size: 13px; }
  h1 { font-size: 26px; margin: 0 0 2px; }
  h2 { font-size: 12px; letter-spacing: 1.2px; text-transform: uppercase; border-bottom: 2px solid #2F3E9E; padding-bottom: 3px; margin: 22px 0 8px; }
  .biz { color: #454D5A; margin-bottom: 14px; }
  .muted { color: #454D5A; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: start; font-size: 11px; text-transform: uppercase; color: #454D5A; border-bottom: 1px solid #12161C; padding: 4px 6px; }
  td { padding: 5px 6px; border-bottom: 1px solid #CDD2DA; vertical-align: top; }
  .n { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .grade { font-weight: 800; letter-spacing: 1px; white-space: nowrap; }
  .total td { font-weight: bold; border-bottom: 2px solid #12161C; }
  .note { margin-top: 24px; font-size: 11px; color: #454D5A; }
`;

function header(settings: Settings): string {
  const name = settings.businessName ? `<strong>${esc(settings.businessName)}</strong><br>` : '';
  return settings.businessName || settings.businessContact ? `<div class="biz">${name}${multiline(settings.businessContact)}</div>` : '';
}

function page(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;
}

function vehicleBlock(i: Inspection): string {
  const odo = i.odometer === null ? '' : ` &nbsp; Odometer ${i.odometer} ${i.odometerUnit}`;
  const vin = i.vin ? `<br>VIN ${esc(i.vin)}${vinWarning(i.vin) ? ' <span class="muted">(check digit not matched)</span>' : ''}` : '';
  const customer = [i.customerName, i.phone].filter(Boolean).map(esc).join(', ');
  return `<h1>${esc(vehicleLabel(i))}</h1><p class="muted">${formatNumber(i.number)} &nbsp; Inspected ${esc(i.inspectedOn)}`
    + `${vehicleTag(i) ? ` &nbsp; ${esc(vehicleTag(i))}` : ''}${odo}${vin}${customer ? `<br>${customer}` : ''}</p>`;
}

/** Systems and grades as words, with the technician's notes. The grades are the technician's own opinion. */
export function inspectionReportHtml(i: Inspection, items: readonly Item[], settings: Settings): string {
  const rows = [...items].sort((a, b) => a.position - b.position).map((it) => `<tr><td>${esc(it.name)}</td>`
    + `<td class="grade">${GRADE_WORDS[it.grade]}</td><td>${multiline(it.note)}</td></tr>`).join('');
  const count = (g: Item['grade']) => items.filter((it) => it.grade === g).length;
  return page(`${formatNumber(i.number)} inspection report`, `${header(settings)}${vehicleBlock(i)}
    <h2>Inspection report</h2>
    <p>${count('ok')} OK, ${count('watch')} WATCH, ${count('fix')} FIX, ${count('ungraded')} not graded.</p>
    <table><tr><th>System</th><th>Grade</th><th>Notes</th></tr>${rows}</table>
    ${i.notes ? `<h2>Notes</h2><p>${multiline(i.notes)}</p>` : ''}
    <p class="note">Grades and notes are the technician's own observations, recorded in LiftSheet. This report is not a safety, roadworthiness or repair-quality certificate.</p>`);
}

function lineRow(l: EstimateLine, i: Inspection, itemName: string): string {
  const decided = l.record ? `<br><span class="muted">${esc(l.record.name)}, ${esc(l.record.date)}, ${esc(METHOD_LABELS[l.record.method])}${l.record.note ? `, ${esc(l.record.note)}` : ''}</span>` : '';
  return `<tr><td>${esc(l.description)} <span class="muted">(${KIND_LABELS[l.kind]}${itemName ? `, ${esc(itemName)}` : ''})</span>`
    + `<br><span class="muted">${esc(lineFormula(l, i.currency))}</span>${decided}</td>`
    + `<td class="grade">${DECISION_WORDS[l.decision]}</td><td class="n">${esc(formatCurrency(lineTotalMinor(l), i.currency))}</td></tr>`;
}

function totalsRows(label: string, t: Totals, i: Inspection): string {
  const m = (n: number) => esc(formatCurrency(n, i.currency));
  const tax = i.taxBps > 0 ? `<tr><td colspan="2" class="n">${label} tax ${formatRatePercent(i.taxBps)}%</td><td class="n">${m(t.tax)}</td></tr>` : '';
  return `<tr><td colspan="2" class="n">${label} subtotal</td><td class="n">${m(t.subtotal)}</td></tr>${tax}`
    + `<tr class="total"><td colspan="2" class="n">${label} total</td><td class="n">${m(t.total)}</td></tr>`;
}

/** The estimate: every line with its formula and decision, then the approved and declined totals apart. */
export function estimateHtml(i: Inspection, items: readonly Item[], lines: readonly EstimateLine[], settings: Settings): string {
  const names = new Map(items.map((it) => [it.id, it.name] as const));
  const ordered = [...lines].sort((a, b) => a.position - b.position);
  const rows = ordered.map((l) => lineRow(l, i, l.itemId ? names.get(l.itemId) ?? '' : '')).join('');
  const t = estimateTotals(lines, i.taxBps);
  return page(`${formatNumber(i.number)} estimate`, `${header(settings)}${vehicleBlock(i)}
    <h2>Estimate</h2>
    <table><tr><th>Line</th><th>Decision</th><th class="n">Total</th></tr>${rows || '<tr><td colspan="3" class="muted">No estimate lines.</td></tr>'}</table>
    <h2>Totals</h2>
    <table>${totalsRows('Approved', t.approved, i)}${totalsRows('Awaiting decision', t.pending, i)}${totalsRows('Declined', t.declined, i)}</table>
    <p class="note">Each line is rounded to the cent once; tax is worked out once on each subtotal. A decision record notes who answered, when and how. It is not an electronic signature. Prepared with LiftSheet from details entered by the user.</p>`);
}
