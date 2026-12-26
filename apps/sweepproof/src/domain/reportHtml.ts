import { escapeHtml, type SiteSummary } from './report.ts';
import { REPORT_DISCLAIMER, SKIP_REASON_LABEL, SKIP_REASONS, type VisitStatus } from './types.ts';

export interface HtmlFormat {
  readonly date: (key: string) => string;
  readonly time: (ms: number) => string;
  readonly duration: (minutes: number) => string;
}

const STATUS_TEXT: Readonly<Record<VisitStatus, string>> = {
  inProgress: 'In progress', unfinished: 'Unfinished', done: 'Done', doneWithIssues: 'Done with issues', void: 'Void',
};

const e = escapeHtml;

const STYLE = `
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #13201F; margin: 28px; font-size: 12px; }
  h1 { font-size: 22px; margin: 0 0 2px; } h2 { font-size: 14px; margin: 22px 0 6px; border-bottom: 2px solid #13201F; padding-bottom: 3px; }
  .meta { color: #465857; margin: 2px 0; }
  .grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .box { border: 1px solid #C9D6D4; border-radius: 8px; padding: 8px 12px; min-width: 96px; }
  .box b { display: block; font-size: 20px; } .box span { color: #465857; }
  table { width: 100%; border-collapse: collapse; } th, td { text-align: left; padding: 5px 6px; border-bottom: 1px solid #C9D6D4; vertical-align: top; }
  th { background: #DDE7E5; } .note { margin-top: 24px; color: #465857; font-style: italic; }
`;

function box(label: string, value: string): string {
  return `<div class="box"><b>${e(value)}</b><span>${e(label)}</span></div>`;
}

function visitRows(s: SiteSummary, f: HtmlFormat): string {
  if (s.visits.length === 0) return '<tr><td colspan="7">No visits recorded in this period.</td></tr>';
  return s.visits.map((v) => `<tr>
    <td>${e(f.date(v.date))}</td><td>${e(v.cleaner || '-')}</td>
    <td>${e(f.time(v.startedAt))}${v.endedAt === null ? '' : ` to ${e(f.time(v.endedAt))}`}</td>
    <td>${v.durationMinutes === null ? '-' : e(f.duration(v.durationMinutes))}</td>
    <td>${v.done} done, ${v.skipped} skipped, ${v.issues} ${v.issues === 1 ? 'issue' : 'issues'}${v.notMarked ? `, ${v.notMarked} not marked` : ''}</td>
    <td>${e(STATUS_TEXT[v.status])}</td><td>${v.addenda}</td></tr>`).join('');
}

/** The monthly report as HTML. Every interpolated string passes through escapeHtml. */
export function reportHtml(s: SiteSummary, business: string, contact: string, f: HtmlFormat): string {
  const reasons = SKIP_REASONS.filter((r) => s.skippedByReason[r] > 0)
    .map((r) => `${SKIP_REASON_LABEL[r]}: ${s.skippedByReason[r]}`).join(', ');
  const missed = s.missedDates.length ? s.missedDates.map((d) => e(f.date(d))).join('<br>') : 'None';
  const issues = s.issues.length
    ? `<table><tr><th>Date</th><th>Area</th><th>Task</th><th>Note</th></tr>${s.issues.map((i) =>
      `<tr><td>${e(f.date(i.date))}</td><td>${e(i.area)}</td><td>${e(i.task)}</td><td>${e(i.note)}</td></tr>`).join('')}</table>`
    : '<p>No issues noted.</p>';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${STYLE}</style></head><body>
    <h1>${e(s.site.name)}</h1>
    <p class="meta">${e(f.date(s.from))} to ${e(f.date(s.to))}</p>
    ${s.site.address ? `<p class="meta">${e(s.site.address)}</p>` : ''}
    ${business ? `<p class="meta">${e(business)}${contact ? `, ${e(contact)}` : ''}</p>` : ''}
    <div class="grid">${box('Expected days', String(s.expectedDays))}${box('Visits', String(s.visitCount))}
    ${box('Missed days', String(s.missedDates.length))}${box('Issues', String(s.issueCount))}
    ${box('Tasks skipped', String(s.skippedCount))}${box('Time on site', f.duration(s.totalMinutes))}</div>
    ${reasons ? `<p class="meta">Skipped reasons: ${e(reasons)}</p>` : ''}
    ${s.voidedCount ? `<p class="meta">${s.voidedCount} void visit(s) are left out of these counts.</p>` : ''}
    <h2>Visits</h2>
    <table><tr><th>Date</th><th>Cleaner</th><th>Time</th><th>Duration</th><th>Tasks</th><th>Status</th><th>Addenda</th></tr>${visitRows(s, f)}</table>
    <h2>Missed days</h2><p>${missed}</p>
    <h2>Issues</h2>${issues}
    <p class="note">${e(REPORT_DISCLAIMER)}</p></body></html>`;
}
