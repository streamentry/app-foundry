import { plainAmount, formatRate } from './money.ts';
import { toEpochDay, type DateKey } from './dates.ts';
import { sortTrips, tripLength } from './trips.ts';
import { WINDOW_LABELS, type BackupData } from './types.ts';

/** CSV cell with spreadsheet formula-injection protection: = + - @ tab and CR get a leading apostrophe. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = ['Type', 'Label', 'Currency', 'From', 'To', 'Days', 'Amount', 'Note'] as const;

type Row = readonly [string, string, string, string, string, string, string, string];

function ruleNote(d: BackupData['rules'][number]): string {
  const w = d.window;
  const window = w.type === 'ROLLING' ? `${WINDOW_LABELS[w.type]} ${w.days} days` : w.type === 'FIXED' ? `${WINDOW_LABELS[w.type]} ${w.start} to ${w.end}` : WINDOW_LABELS[w.type];
  return `${window}; travel days: ${d.travelMode.toLowerCase()}; places: ${d.places.join(' ')}`;
}

/**
 * One sheet of everything the person typed: trips (with inclusive day counts), balances, rates and rules.
 * Amounts and rates are plain text with "." as the decimal mark. Open trips count through `today`.
 */
export function toCSV(d: BackupData, today: DateKey): string {
  const accounts = new Map(d.accounts.map((a) => [a.id, a] as const));
  const rows: Row[] = [];
  for (const t of [...sortTrips(d.trips)].reverse()) {
    rows.push([t.planned ? 'Planned trip' : 'Trip', t.place, '', t.entry, t.exit ?? '', String(tripLength(t, today)), '', t.note]);
  }
  const entries = [...d.entries].sort((a, b) => toEpochDay(a.date) - toEpochDay(b.date) || a.id.localeCompare(b.id));
  for (const e of entries) {
    const a = accounts.get(e.accountId);
    rows.push(['Balance', a?.label ?? '', a?.currency ?? '', e.date, '', '', plainAmount(e.balanceMinor, a?.currency ?? 'USD'), '']);
  }
  for (const r of [...d.rates].sort((a, b) => a.year - b.year || a.currency.localeCompare(b.currency))) {
    rows.push(['Rate', r.currency, d.settings.homeCurrency, String(r.year), '', '', formatRate(r.rateMicros), 'you set this']);
  }
  for (const r of d.rules) rows.push(['Rule', r.name, '', '', '', String(r.limitDays), '', ruleNote(r)]);
  if (d.settings.thresholdMinor !== null) {
    rows.push(['Threshold', 'Threshold', d.settings.homeCurrency, '', '', '', plainAmount(d.settings.thresholdMinor, d.settings.homeCurrency), 'you set this']);
  }
  return [[...CSV_HEADER], ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
