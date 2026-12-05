import { lineFormula } from './estimate.ts';
import type { JobSummary } from './summary.ts';
import { pitchLabel, slopeFactor, slopedAreaCs } from './roof.ts';
import { UNIT_NAMES } from './model.ts';
import { plainScaled } from './text.ts';
import { formatLength, formatRun } from './units.ts';

/** CSV cell with spreadsheet formula-injection protection. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Job date', 'Client', 'Address', 'Row', 'Name', 'Length', 'Width', 'Pitch', 'Slope factor', 'Sloped area (sq ft)',
  'Unit', 'Quantity', 'Unit price', 'Amount', 'Note',
] as const;

const EMPTY = (n: number): string[] => Array.from({ length: n }, () => '');

/** Measurements and estimate lines as plain numbers (no digit grouping, so spreadsheets read them). */
export function toCSV(summaries: readonly JobSummary[], currencyLocale = 'en-US'): string {
  const rows: string[][] = [[...CSV_HEADER]];
  for (const s of summaries) {
    const { job } = s;
    const head = [job.date, job.client, job.address];
    for (const p of s.planes) {
      rows.push([...head, 'Plane', p.name, formatLength(p.lengthT, job.units, currencyLocale), formatLength(p.widthT, job.units, currencyLocale),
        pitchLabel(p.rise), slopeFactor(p.rise).toFixed(4), plainScaled(slopedAreaCs(p), 2), ...EMPTY(5)]);
    }
    const { roof } = s;
    rows.push([...head, 'Total', 'Sloped area', '', '', '', '', plainScaled(roof.areaCs, 2), 'sq ft', '', '', '', `Squares ${plainScaled(roof.squaresCenti, 2)}`]);
    rows.push([...head, 'Total', 'Squares with waste', '', '', '', '', '', 'square', plainScaled(roof.squaresWasteCenti, 2), '', '', `Waste ${job.wasteBp / 100} %`]);
    rows.push([...head, 'Total', 'Bundles', '', '', '', '', '', 'bundle', String(roof.bundles), '', '', `${job.bundlesTenths / 10} per square`]);
    rows.push([...head, 'Total', 'Starter', formatRun(roof.linear.starterT, job.units, currencyLocale), '', '', '', '', '', '', '', '', 'Eaves + rakes']);
    rows.push([...head, 'Total', 'Ridge cap', formatRun(roof.linear.ridgeCapT, job.units, currencyLocale), '', '', '', '', '', '', '', '', 'Ridges + hips']);
    for (const r of s.estimate.lines) {
      rows.push([...head, 'Line', r.line.name, '', '', '', '', '', UNIT_NAMES[r.line.unit], plainScaled(r.qtyCenti, 2),
        r.line.unitPriceCents === null ? '' : plainScaled(r.line.unitPriceCents, 2), plainScaled(r.amountCents, 2), lineFormula(r, '', currencyLocale)]);
    }
    rows.push([...head, 'Estimate', 'Subtotal', ...EMPTY(8), plainScaled(s.estimate.subtotalCents, 2), '']);
    rows.push([...head, 'Estimate', 'Tax', ...EMPTY(8), plainScaled(s.estimate.taxCents, 2), `${job.taxBp / 100} %`]);
    rows.push([...head, 'Estimate', 'Total', ...EMPTY(8), plainScaled(s.estimate.totalCents, 2), '']);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
