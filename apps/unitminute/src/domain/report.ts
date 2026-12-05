import { sessionUnits, formatSessionLabel } from './session.ts';
import { RULE_SOURCE } from './units.ts';
import { SESSION_STATUS_LABELS, type Session } from './types.ts';

/** Escapes text for HTML. Every interpolated string in a report goes through this. */
export function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

const STYLE = `body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#1A1418;margin:32px;font-size:13px}
h1{font-size:22px;margin:0}h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#574B53;margin:22px 0 6px}
table{width:100%;border-collapse:collapse}th,td{padding:5px 4px;border-bottom:1px solid #DACFD5;text-align:left;vertical-align:top}
.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.m{font-family:Menlo,monospace;font-size:12px}
.muted{color:#574B53}.total td{border-top:2px solid #1A1418;font-weight:700}`;

function sessionBlock(s: Session): string {
  const u = sessionUnits(s, 0);
  const title = `${formatSessionLabel(s.number)} &middot; ${esc(s.clientCode)} &middot; ${esc(SESSION_STATUS_LABELS[s.status])}`;
  const amended = s.amendedFromId ? `<div class="muted">Amended copy. Reason: ${esc(s.amendReason)}</div>` : '';
  const rows = u.lines.map((l) => `<tr><td>${esc(l.code)}</td><td class="n">${l.minutes} min</td><td class="n">${u.resolved ? l.units : 'tie'}</td></tr>`).join('')
    + u.untimed.map((c) => `<tr><td>${esc(c)} <span class="muted">(untimed)</span></td><td class="n">&ndash;</td><td class="n">1</td></tr>`).join('');
  const steps = u.steps.map((t) => `<div class="m">${esc(t)}</div>`).join('');
  return `<h2>${title}</h2>${amended}
<table><tr><th>Service</th><th class="n">Minutes</th><th class="n">Units</th></tr>${rows}
<tr class="total"><td>Total</td><td class="n">${u.timedMinutes} min</td><td class="n">${u.resolved ? u.totalUnits : 'tie'}</td></tr></table>${steps}`;
}

/** The day sheet: each session's minutes, the unit working, and the rule's source. Records and arithmetic only. */
export function dayHtml(date: string, sessions: readonly Session[]): string {
  const body = sessions.length === 0 ? '<p class="muted">No sessions on this date.</p>' : sessions.map(sessionBlock).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${STYLE}</style></head><body>
<h1>Day sheet</h1><div class="muted">${esc(date)}</div>${body}
<h2>Rule</h2><div class="muted">${esc(RULE_SOURCE)}</div>
<div class="muted" style="margin-top:12px">Arithmetic and records only. Not billing advice.</div></body></html>`;
}
