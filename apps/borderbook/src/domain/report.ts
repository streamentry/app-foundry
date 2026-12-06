import { yearBalances } from './balances.ts';
import { daysInYear } from './bands.ts';
import { summarizeRules, leftText } from './counting.ts';
import { toEpochDay, yearEnd, yearOf, yearStart, type DateKey } from './dates.ts';
import { formatAmount, formatRate, plainAmount } from './money.ts';
import { sortTrips } from './trips.ts';
import { RULE_STATE_LABELS, WINDOW_LABELS, type BackupData, type Trip } from './types.ts';

export const SCOPE_NOTE = 'Your own counts. Not tax, residency or immigration advice.';

export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const e = escapeHtml;
const cell = (v: string, align = ''): string => `<td${align ? ` style="text-align:${align}"` : ''}>${e(v)}</td>`;
const head = (cols: readonly string[]): string => `<tr>${cols.map((c) => `<th>${e(c)}</th>`).join('')}</tr>`;

/** The date a year's rule counts are read as of: today, kept inside that year. */
export function reportDate(year: number, today: DateKey): DateKey {
  if (toEpochDay(today) < toEpochDay(yearStart(year))) return yearStart(year);
  return toEpochDay(today) > toEpochDay(yearEnd(year)) ? yearEnd(year) : today;
}

function tripsTable(trips: readonly Trip[], year: number, today: DateKey, name: (code: string) => string): string {
  const inYear = sortTrips(trips).reverse().filter((t) => daysInYear(t, year, today) > 0);
  const rows = inYear.map((t) => `<tr>${cell(`${name(t.place)} (${t.place})`)}${cell(t.entry)}${cell(t.exit ?? 'still there')}${cell(String(daysInYear(t, year, today)), 'end')}${cell(t.planned ? 'planned' : 'taken')}${cell(t.note)}</tr>`);
  return `<h2>Trips</h2><table>${head(['Place', 'Entry', 'Exit', `Days in ${year}`, 'Status', 'Note'])}${rows.join('') || `<tr><td colspan="6">No trips in ${year}</td></tr>`}</table>`;
}

function rulesTable(d: BackupData, asOf: DateKey): string {
  const rows = summarizeRules(d.rules, d.trips, asOf, d.settings.nearDays).map(({ rule, used, left, state, window }) => {
    const w = rule.window;
    const kind = w.type === 'ROLLING' ? `${WINDOW_LABELS[w.type]}, ${w.days} days` : WINDOW_LABELS[w.type];
    return `<tr>${cell(rule.name)}${cell(rule.places.join(' '))}${cell(kind)}${cell(`${window.start} to ${window.end}`)}${cell(String(used), 'end')}${cell(String(rule.limitDays), 'end')}${cell(`${leftText(left)} (${RULE_STATE_LABELS[state]})`)}</tr>`;
  });
  return `<h2>Rules you set</h2><p class="muted">Counts are read as of ${e(asOf)} from trips marked taken. Each rule's limit, window and travel-day setting is what you entered.</p><table>${head(['Rule', 'Places', 'Window', 'Dates', 'Used', 'Limit', 'Left'])}${rows.join('') || '<tr><td colspan="7">No rules set</td></tr>'}</table>`;
}

function balancesTable(d: BackupData, year: number): string {
  const home = d.settings.homeCurrency;
  const y = yearBalances(d.accounts, d.entries, d.rates, home, d.settings.thresholdMinor, year);
  const rows = y.rows.map((r) => `<tr>${cell(r.account.label)}${cell(r.account.currency)}${cell(r.high ? `${plainAmount(r.high.balanceMinor, r.account.currency)} on ${r.high.date}` : 'no entries', 'end')}${cell(r.convertedMinor === null ? (r.missingRate ? 'rate missing' : '') : formatAmount(r.convertedMinor, home, 'en-US'), 'end')}</tr>`);
  const rates = d.rates.filter((r) => r.year === year).map((r) => `${r.currency} ${formatRate(r.rateMicros)}`).join(', ');
  let verdict = 'Add every needed rate to compare with a threshold.';
  if (d.settings.thresholdMinor === null) verdict = 'No threshold set.';
  else if (y.complete && y.side !== null) {
    const diff = formatAmount(y.differenceMinor ?? 0, home, 'en-US');
    verdict = y.side === 'EQUAL' ? 'Equal to your threshold.' : `${y.side === 'ABOVE' ? 'Above' : 'Below'} your threshold by ${diff}.`;
  }
  const threshold = d.settings.thresholdMinor === null ? '' : ` Threshold you set: ${formatAmount(d.settings.thresholdMinor, home, 'en-US')}.`;
  return `<h2>Balance high-waters, ${year}</h2><table>${head(['Account', 'Currency', 'Highest balance entered', `In ${home}`])}${rows.join('') || '<tr><td colspan="4">No accounts</td></tr>'}</table>`
    + `<p><strong>Total of converted high-waters: ${e(formatAmount(y.totalMinor, home, 'en-US'))}.</strong> ${e(verdict)}${e(threshold)}</p>`
    + (rates ? `<p class="muted">Rates you set for ${year} (${e(home)} per 1 unit): ${e(rates)}.</p>` : '');
}

const STYLE = 'body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#1E1A16;margin:32px}h1{font-family:Georgia,serif;font-size:24px;margin:0 0 4px}'
  + 'h2{font-size:15px;margin:22px 0 6px}table{border-collapse:collapse;width:100%;font-size:11px}th,td{border:1px solid #DCD2C2;padding:4px 6px;text-align:start}'
  + 'th{background:#ECE5D9}.muted{color:#59504A;font-size:11px}';

/** A printable year summary. Every interpolated string is escaped. `name` turns a place code into a display name. */
export function yearReportHtml(d: BackupData, year: number, today: DateKey, name: (code: string) => string = (c) => c): string {
  const asOf = reportDate(year, today);
  return `<!doctype html><html><head><meta charset="utf-8"><style>${STYLE}</style></head><body>`
    + `<h1>BorderBook year summary ${year}</h1><p class="muted">${e(SCOPE_NOTE)} Made on ${e(today)} from dates and figures typed into the app.</p>`
    + `${tripsTable(d.trips, year, today, name)}${rulesTable(d, asOf)}${balancesTable(d, year)}</body></html>`;
}

export const currentYear = (today: DateKey): number => yearOf(today);
