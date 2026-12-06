import { quarterEnd, quarterLabel } from './quarters.ts';
import { formatAccounting } from './money.ts';
import { formatEntryRef } from './entries.ts';
import { amountsOf, signedGrossMinor } from './tax.ts';
import { quarterTotals, sortForTape } from './totals.ts';
import { KIND_LABELS, type Category, type Entry, type Settings } from './types.ts';

/** Escapes text for HTML. Every interpolated string in a report goes through this. */
export function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

const STYLE = `body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#161A16;margin:32px;font-size:13px}
h1{font-size:22px;margin:0}h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#4B544A;margin:22px 0 6px}
table{width:100%;border-collapse:collapse}th,td{padding:5px 4px;border-bottom:1px solid #C9D6C3;text-align:left;vertical-align:top}
.n{text-align:right;font-family:Menlo,monospace;white-space:nowrap}.void{text-decoration:line-through;color:#5E6670}
.sum td{font-size:15px}.muted{color:#4B544A}.note{margin-top:22px;font-size:12px;color:#4B544A}`;

function summaryRows(entries: readonly Entry[], start: string, currency: string): string {
  const t = quarterTotals(entries, start);
  const money = (m: number): string => esc(formatAccounting(m, currency, 'en'));
  const rows: readonly (readonly [string, number])[] = [
    ['Income, net of tax', t.incomeNetMinor], ['Expenses, net of tax', t.expenseNetMinor], ['Profit before tax', t.profitBeforeTaxMinor],
    ['Tax collected on income', t.taxCollectedMinor], ['Tax paid on expenses', t.taxPaidMinor], ['Tax position (collected minus paid, for your records)', t.taxPositionMinor],
  ];
  return rows.map(([label, value]) => `<tr class="sum"><td>${esc(label)}</td><td class="n">${money(value)}</td></tr>`).join('');
}

function lineRow(e: Entry, names: ReadonlyMap<string, string>, currency: string): string {
  const a = amountsOf(e);
  const cls = e.status === 'void' ? ' class="void"' : '';
  const money = (m: number): string => esc(formatAccounting(m, currency, 'en'));
  const sign = e.status === 'void' ? 0 : signedGrossMinor(e);
  return `<tr${cls}><td>${esc(formatEntryRef(e.number))}</td><td>${esc(e.date)}</td>
<td>${esc(e.description)}<div class="muted">${esc(KIND_LABELS[e.kind])} &middot; ${esc(names.get(e.categoryId) ?? '')}${e.status === 'void' ? ` &middot; void: ${esc(e.voided?.reason ?? '')}` : ''}</div></td>
<td class="n">${money(a.netMinor)}</td><td class="n">${money(a.taxMinor)}</td><td class="n">${e.status === 'void' ? 'void' : money(sign)}</td></tr>`;
}

/** The quarter summary as HTML for the print-to-PDF step. Lines are listed in tape order, void lines struck through. */
export function quarterHtml(args: {
  readonly entries: readonly Entry[]; readonly categories: readonly Category[]; readonly settings: Settings; readonly start: string;
}): string {
  const { entries, categories, settings, start } = args;
  const names = new Map(categories.map((c) => [c.id, c.name] as const));
  const inQuarter = sortForTape(entries).filter((e) => e.date >= start && e.date <= quarterEnd(start));
  const rows = inQuarter.map((e) => lineRow(e, names, settings.currency)).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${STYLE}</style></head><body>
<h1>${esc(settings.businessName || 'SoloLedger')}</h1>
<h2>${esc(quarterLabel(start, settings.fiscalStartMonth))} &middot; ${esc(start)} to ${esc(quarterEnd(start))}</h2>
<table>${summaryRows(entries, start, settings.currency)}</table>
<h2>Entries</h2>
<table><tr><th>Ref</th><th>Date</th><th>Entry</th><th class="n">Net</th><th class="n">Tax</th><th class="n">Gross</th></tr>${rows}</table>
<p class="note">A record of the owner's entries and the arithmetic on them. Not tax or accounting advice. Nothing is filed.</p>
</body></html>`;
}
