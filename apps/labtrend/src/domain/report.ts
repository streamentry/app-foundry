import { buildChart, type ChartModel } from './chart.ts';
import { medicationEvents, medicationState, lastDose, type MedEvent } from './medication.ts';
import { DEFAULT_FORMAT, type SummaryFormat } from './summary.ts';
import { annotate } from './trend.ts';
import { BAND_LABELS, EVENT_LABELS, MAX_SUMMARY_TESTS, MED_STATE_LABELS, type Medication, type Person, type Result, type Span, type Test } from './types.ts';

export const SUMMARY_FOOTER = 'Typed by the user. Not a medical record or advice.';
export const SUMMARY_MAX_MEDICATIONS = 8;
export const SUMMARY_MAX_EVENTS = 5;

export function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const W = 230;
const H = 64;
const PAD = 6;
const px = (x: number): string => (PAD + x * (W - PAD * 2)).toFixed(1);
const py = (y: number): string => (H - PAD - y * (H - PAD * 2)).toFixed(1);

/** A small inline SVG of the chart: range band, dashed medication markers, line segments and dots. Numbers only, no user text. */
export function sparklineSvg(model: ChartModel): string {
  const parts: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">`];
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#F4F7F8"/>`);
  if (model.band) {
    const top = py(model.band.to);
    const bottom = py(model.band.from);
    parts.push(`<rect x="0" y="${top}" width="${W}" height="${(Number(bottom) - Number(top)).toFixed(1)}" fill="#155E75" fill-opacity="0.13"/>`);
  }
  for (const m of model.markers) parts.push(`<line x1="${px(m.x)}" y1="2" x2="${px(m.x)}" y2="${H - 2}" stroke="#45545B" stroke-width="1" stroke-dasharray="3 3"/>`);
  for (const [a, b] of model.segments) {
    const p = model.points[a];
    const q = model.points[b];
    if (p && q) parts.push(`<line x1="${px(p.x)}" y1="${py(p.y)}" x2="${px(q.x)}" y2="${py(q.y)}" stroke="#155E75" stroke-width="2"/>`);
  }
  for (const p of model.points) parts.push(`<circle cx="${px(p.x)}" cy="${py(p.y)}" r="3" fill="#155E75"/>`);
  parts.push('</svg>');
  return parts.join('');
}

export interface SummaryInput {
  readonly person: Person;
  readonly tests: readonly Test[];
  readonly results: readonly Result[];
  readonly medications: readonly Medication[];
  readonly span: Span;
  readonly today: string;
  readonly fmt?: SummaryFormat;
  readonly formatDate?: (date: string) => string;
}

export interface SummaryLine { readonly date: string; readonly value: string; readonly unit: string; readonly band: string }

/** The last three results of a test inside the span, newest first, with the band in words. */
export function lastThree(test: Test, results: readonly Result[], model: ChartModel, fmt: SummaryFormat = DEFAULT_FORMAT): SummaryLine[] {
  const ids = new Set(model.points.map((p) => p.id));
  return annotate(test, results.filter((r) => r.testId === test.id && ids.has(r.id))).slice(-3).reverse().map((v) => ({
    date: v.result.date, value: fmt.value(v.result.mantissa, test.decimals), unit: v.result.unit, band: BAND_LABELS[v.band],
  }));
}

function eventText(e: MedEvent, date: (d: string) => string, fmt: SummaryFormat): string {
  const dose = e.doseMantissa !== null && e.doseDecimals !== null ? ` ${fmt.value(e.doseMantissa, e.doseDecimals)} ${e.doseUnit}` : '';
  return `${EVENT_LABELS[e.kind]} ${date(e.date)}${dose}`;
}

function rangeText(test: Test, fmt: SummaryFormat): string {
  const { low, high } = test;
  if (low === null && high === null) return 'No range entered';
  const unit = test.unit ? ` ${test.unit}` : '';
  if (low !== null && high !== null) return `Your range: ${fmt.value(low, test.decimals)} to ${fmt.value(high, test.decimals)}${unit}`;
  if (low !== null) return `Your range: ${fmt.value(low, test.decimals)} and above${unit}`;
  return `Your range: up to ${fmt.value(high ?? 0, test.decimals)}${unit}`;
}

function testBlock(test: Test, results: readonly Result[], events: readonly MedEvent[], input: SummaryInput, date: (d: string) => string, fmt: SummaryFormat): string {
  const model = buildChart({ test, results: results.filter((r) => r.testId === test.id), events, span: input.span, today: input.today });
  const lines = lastThree(test, results, model, fmt);
  const range = rangeText(test, fmt);
  const rows = lines.length
    ? lines.map((l) => `<tr><td>${esc(date(l.date))}</td><td class="n">${esc(l.value)} ${esc(l.unit)}</td><td>${esc(l.band)}</td></tr>`).join('')
    : '<tr><td colspan="3">No results in this span</td></tr>';
  return `<section class="test"><div class="head"><h2>${esc(test.name)}</h2><p>${esc(test.unit)} · ${esc(range)}</p></div>`
    + `<div class="body">${sparklineSvg(model)}<table>${rows}</table></div></section>`;
}

function medicationBlock(meds: readonly Medication[], today: string, date: (d: string) => string, fmt: SummaryFormat): string {
  if (meds.length === 0) return '<p class="muted">No medications entered.</p>';
  const shown = meds.slice(0, SUMMARY_MAX_MEDICATIONS);
  const items = shown.map((m) => {
    const events = medicationEvents([m]).slice(-SUMMARY_MAX_EVENTS).map((e) => eventText(e, date, fmt)).join(' · ');
    const dose = lastDose(m);
    const head = `${esc(m.name)}, ${esc(fmt.value(dose.mantissa, dose.decimals))} ${esc(m.doseUnit)}${m.schedule ? `, ${esc(m.schedule)}` : ''}`;
    return `<li><strong>${head}</strong> (${esc(MED_STATE_LABELS[medicationState(m, today)])}) <span class="muted">${esc(events)}</span></li>`;
  });
  const more = meds.length > shown.length ? `<li class="muted">${meds.length - shown.length} more in the app</li>` : '';
  return `<ul>${items.join('')}${more}</ul>`;
}

const STYLE = `
  @page { margin: 14mm; }
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #121A1E; font-size: 10.5px; line-height: 1.35; }
  h1 { font-size: 17px; margin: 0 0 2px; } h2 { font-size: 12px; margin: 0; } h3 { font-size: 11px; margin: 10px 0 4px; text-transform: uppercase; letter-spacing: .06em; color: #45545B; }
  p { margin: 0; } .muted { color: #45545B; }
  .test { border-top: 1px solid #CBD7DC; padding: 5px 0; page-break-inside: avoid; }
  .head { display: flex; justify-content: space-between; align-items: baseline; }
  .body { display: flex; gap: 12px; align-items: center; margin-top: 3px; }
  table { border-collapse: collapse; flex: 1; } td { padding: 1px 6px 1px 0; } td.n { font-variant-numeric: tabular-nums; font-weight: 600; white-space: nowrap; }
  ul { margin: 0; padding-left: 14px; } li { margin-bottom: 2px; }
  footer { margin-top: 10px; border-top: 1px solid #CBD7DC; padding-top: 5px; color: #45545B; }
`;

/** One page: up to six tests (small chart and last three values) and the medication list with change dates. Every string is escaped. */
export function summaryHtml(input: SummaryInput): string {
  const fmt = input.fmt ?? DEFAULT_FORMAT;
  const date = input.formatDate ?? ((d: string): string => d);
  const tests = input.tests.slice(0, MAX_SUMMARY_TESTS);
  const events = medicationEvents(input.medications);
  const omitted = input.tests.length - tests.length;
  const blocks = tests.map((t) => testBlock(t, input.results, events, input, date, fmt)).join('')
    + (omitted > 0 ? `<p class="muted">${omitted} more test${omitted === 1 ? '' : 's'} not shown (one page holds ${MAX_SUMMARY_TESTS}).</p>` : '');
  const spanText = input.span === 'all' ? 'all results' : input.span === '3m' ? 'last 3 months' : 'last 12 months';
  return `<!doctype html><html><head><meta charset="utf-8"><title>LabTrend summary</title><style>${STYLE}</style></head><body>`
    + `<h1>Lab results summary: ${esc(input.person.name || 'Me')}</h1>`
    + `<p class="muted">${esc(spanText)} to ${esc(date(input.today))}. Dashed lines mark medication changes. The shaded band is the range entered by the user.</p>`
    + `${blocks}<h3>Medications</h3>${medicationBlock(input.medications, input.today, date, fmt)}`
    + `<footer>${esc(SUMMARY_FOOTER)}</footer></body></html>`;
}

