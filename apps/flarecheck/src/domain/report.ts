/** The inspection report as printable HTML. Every interpolated string is escaped. */
import { flattenItems } from './checklist.ts';
import { progress, resultMap, sortDeficiencies } from './inspection.ts';
import { escapeHtml as esc } from './text.ts';
import {
  RESULT_GLYPHS, RESULT_LABELS, SEVERITY_LABELS, type Deficiency, type Inspection, type ItemResult, type Site,
} from './types.ts';

export const REPORT_STATEMENT = 'Findings recorded by the inspector. FlareCheck stores what the inspector entered and counts it. It does not judge whether a building meets any code or standard.';

const STYLE = `
body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#1B1A19;margin:32px;font-size:13px;line-height:1.45}
h1{font-size:22px;margin:0 0 4px}h2{font-size:14px;letter-spacing:.08em;text-transform:uppercase;border-bottom:2px solid #1B1A19;padding-bottom:3px;margin:24px 0 8px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #CFC8BC;padding:5px 6px;text-align:left;vertical-align:top}
.meta td{border:0;padding:1px 6px 1px 0}.counts td{font-size:15px;font-weight:700;border:0}.muted{color:#57524B}
.sev{font-weight:700;text-transform:uppercase}.res{white-space:nowrap;font-weight:600}`;

function counts(inspection: Inspection, results: readonly ItemResult[]): string {
  const p = progress(inspection, results);
  const cell = (n: number, label: string) => `<td>${n} <span class="muted">${esc(label)}</span></td>`;
  return `<table class="counts"><tr>${cell(p.pass, 'Pass')}${cell(p.deficient, 'Deficient')}${cell(p.na, 'N/A')}${cell(p.notChecked, 'Not checked')}</tr></table>`;
}

function deficiencyList(defs: readonly Deficiency[]): string {
  if (defs.length === 0) return '<p>No deficiencies were recorded.</p>';
  const rows = sortDeficiencies(defs).map((d) => `<tr><td class="sev">${esc(SEVERITY_LABELS[d.severity])}</td>`
    + `<td>${esc(d.sectionTitle)}<br><strong>${esc(d.itemText)}</strong>${d.note ? `<br>${esc(d.note)}` : ''}</td>`
    + `<td>${d.correctedOn ? `Corrected ${esc(d.correctedOn)}${d.correctionNote ? `<br>${esc(d.correctionNote)}` : ''}` : 'Open'}</td></tr>`);
  return `<table><tr><th>Severity</th><th>Item</th><th>Status</th></tr>${rows.join('')}</table>`;
}

function itemTable(inspection: Inspection, results: readonly ItemResult[]): string {
  const byKey = resultMap(results);
  const rows = flattenItems(inspection.sections).map((item) => {
    const r = byKey.get(item.key);
    const label = r ? `${RESULT_GLYPHS[r.result]} ${RESULT_LABELS[r.result]}` : 'Not checked';
    return `<tr><td class="muted">${esc(item.sectionTitle)}</td><td>${esc(item.text)}</td><td class="res">${esc(label)}</td></tr>`;
  });
  return `<table><tr><th>Section</th><th>Item</th><th>Result</th></tr>${rows.join('')}</table>`;
}

export interface ReportInput {
  readonly site: Site;
  readonly inspection: Inspection;
  readonly results: readonly ItemResult[];
  /** Deficiencies found in this inspection. */
  readonly deficiencies: readonly Deficiency[];
}

export function buildReportHtml({ site, inspection, results, deficiencies }: ReportInput): string {
  const meta = [
    ['Site', site.name], ['Address', site.address], ['Contact', site.contact], ['Inspection date', inspection.date],
    ['Inspector', inspection.inspector || 'Not entered'], ['Checklist', inspection.templateName],
  ].filter(([, v]) => v).map(([k, v]) => `<tr><td class="muted">${esc(k ?? '')}</td><td>${esc(v ?? '')}</td></tr>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(`Inspection report ${site.name} ${inspection.date}`)}</title><style>${STYLE}</style></head><body>`
    + `<h1>Inspection report</h1><table class="meta">${meta}</table>`
    + `<h2>Summary</h2>${counts(inspection, results)}`
    + `<h2>Deficiencies</h2>${deficiencyList(deficiencies)}`
    + `<h2>All items</h2>${itemTable(inspection, results)}`
    + `<p class="muted">${esc(REPORT_STATEMENT)}</p></body></html>`;
}
