import type { DateKey } from './dates.ts';
import { formatDateTime, formatDay } from './format.ts';
import { revisionText } from './csv.ts';
import { computeBalance, myShareMinor, otherShareMinor } from './ledger.ts';
import { formatCurrency, formatPercent } from './money.ts';
import { entryDay, handoverLabel, sortOldestFirst } from './timeline.ts';
import {
  EXPENSE_LABELS, INCIDENT_LABELS, KIND_LABELS, REIMBURSEMENT_LABELS, type Entry, type Settings,
} from './types.ts';

/** Escapes every interpolated string for HTML text and attribute positions. */
export function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const multiline = (value: string): string => esc(value).replace(/\n/g, '<br>');

export interface ReportRequest {
  readonly entries: readonly Entry[];
  readonly settings: Settings;
  readonly from: DateKey;
  readonly to: DateKey;
  readonly generatedOn: DateKey;
  readonly locale?: string;
}

export function entriesInRange(entries: readonly Entry[], from: DateKey, to: DateKey): Entry[] {
  return sortOldestFirst(entries.filter((e) => {
    const day = entryDay(e);
    return day >= from && day <= to;
  }));
}

function detail(e: Entry, s: Settings): string {
  const party = (p: 'me' | 'other'): string => (p === 'me' ? 'Me' : s.otherParentLabel);
  switch (e.kind) {
    case 'handover': {
      const who = e.cancelledBy ? `, cancelled by ${party(e.cancelledBy)}` : '';
      return `${handoverLabel(e)}${who}${e.place ? `. Place: ${e.place}` : ''}`;
    }
    case 'incident': return `${INCIDENT_LABELS[e.category]}. ${e.text}${e.followUp ? `\nFollow-up: ${e.followUp}` : ''}`;
    case 'expense': return `${EXPENSE_LABELS[e.category]}${e.description ? `: ${e.description}` : ''}. Paid by ${party(e.paidBy)}.`;
    case 'note': return e.text;
  }
}

function entryRow(e: Entry, s: Settings, locale: string | undefined): string {
  const children = e.children.length ? `<div class="sub">Children: ${esc(e.children.join(', '))}</div>` : '';
  const revisions = e.revisions.length
    ? `<div class="sub">Edited ${e.revisions.length} time${e.revisions.length === 1 ? '' : 's'}: ${esc(revisionText(e.revisions, e.utcOffsetMin))}</div>`
    : '';
  const withdrawn = e.withdrawn
    ? `<div class="sub"><strong>Withdrawn</strong> ${esc(formatDateTime(e.withdrawn.at, e.utcOffsetMin, locale))}. Reason: ${esc(e.withdrawn.reason)}</div>`
    : '';
  return `<tr class="${e.withdrawn ? 'withdrawn' : ''}"><td>${e.seq}</td><td>${esc(formatDateTime(e.occurredAt, e.utcOffsetMin, locale))}</td>`
    + `<td>${esc(KIND_LABELS[e.kind])}</td><td>${multiline(detail(e, s))}${children}${revisions}${withdrawn}</td></tr>`;
}

function expenseSection(entries: readonly Entry[], s: Settings, locale: string | undefined): string {
  const expenses = entries.filter((e) => e.kind === 'expense');
  if (expenses.length === 0) return '';
  const money = (minor: number): string => esc(formatCurrency(minor, s.currency, locale));
  const rows = expenses.map((e) => {
    if (e.kind !== 'expense') return '';
    return `<tr class="${e.withdrawn ? 'withdrawn' : ''}"><td>${e.seq}</td><td>${esc(formatDay(e.occurredAt, e.utcOffsetMin, locale))}</td>`
      + `<td>${esc(EXPENSE_LABELS[e.category])}</td><td class="num">${money(e.amountMinor)}</td><td>${esc(e.paidBy === 'me' ? 'Me' : s.otherParentLabel)}</td>`
      + `<td class="num">${esc(formatPercent(e.otherShareBps))}%</td><td class="num">${money(otherShareMinor(e.amountMinor, e.otherShareBps))}</td>`
      + `<td class="num">${money(myShareMinor(e.amountMinor, e.otherShareBps))}</td><td>${esc(e.withdrawn ? 'Withdrawn' : REIMBURSEMENT_LABELS[e.reimbursement])}</td></tr>`;
  }).join('');
  const b = computeBalance(expenses);
  const sentence = b.netMinor > 0 ? `${esc(s.otherParentLabel)} owes me ${money(b.netMinor)}` : b.netMinor < 0 ? `I owe ${esc(s.otherParentLabel)} ${money(-b.netMinor)}` : 'Nothing is owed either way';
  return `<h2>Shared expenses</h2><table><thead><tr><th>No.</th><th>Date</th><th>Category</th><th>Amount</th><th>Paid by</th><th>Other share</th><th>Other amount</th><th>My amount</th><th>Status</th></tr></thead>`
    + `<tbody>${rows}</tbody></table><p class="balance">Unsettled balance in this range: ${sentence}. Settled, waived and withdrawn expenses are not counted.</p>`;
}

const STYLE = 'body{font:12px -apple-system,Helvetica,Arial,sans-serif;color:#1d1915;margin:24px}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:22px 0 6px}'
  + 'table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #d9d1c6;padding:5px 6px;text-align:start;vertical-align:top}th{font-weight:600;color:#574f47}'
  + '.num{text-align:end;font-variant-numeric:tabular-nums}.sub{color:#574f47;margin-top:3px}.withdrawn{color:#6b6359;text-decoration:line-through}'
  + '.withdrawn .sub{text-decoration:none}.balance{margin-top:8px;font-weight:600}.foot{margin-top:28px;color:#574f47;border-top:1px solid #d9d1c6;padding-top:8px}';

/** The dated report: entries in time order with revision marks, then the expense table and balance, then the footer. */
export function reportHtml(req: ReportRequest): string {
  const { settings: s, locale } = req;
  const inRange = entriesInRange(req.entries, req.from, req.to);
  const body = inRange.length
    ? `<table><thead><tr><th>No.</th><th>Date and time</th><th>Type</th><th>Details</th></tr></thead><tbody>${inRange.map((e) => entryRow(e, s, locale)).join('')}</tbody></table>`
    : '<p>No entries in this range.</p>';
  const children = s.children.length ? ` Children: ${esc(s.children.join(', '))}.` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><title>ParentLog</title><style>${STYLE}</style></head><body>`
    + `<h1>ParentLog</h1><div class="sub">${esc(req.from)} to ${esc(req.to)}. ${inRange.length} entr${inRange.length === 1 ? 'y' : 'ies'}.${children}`
    + ` Times are the local time when each entry was made. Edits are listed with each entry.</div>`
    + `${body}${expenseSection(inRange, s, locale)}`
    + `<p class="foot">Created by the user in ParentLog on ${esc(req.generatedOn)}. Not verified by any third party.</p></body></html>`;
}
