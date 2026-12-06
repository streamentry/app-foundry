import { medicationEvents } from './medication.ts';
import { formatBps, formatValue } from './numbers.ts';
import { annotate } from './trend.ts';
import { BAND_LABELS, EVENT_LABELS, type Medication, type Person, type Result, type Test } from './types.ts';

/** CSV cell with spreadsheet formula-injection protection: = + - @ tab and CR get a leading apostrophe. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Type', 'Person', 'Name', 'Date', 'Value', 'Unit', 'Your range low', 'Your range high', 'Against your range', 'Change', 'Change %', 'Lab', 'Note',
] as const;

/** Columns the app writes from integers (values, ranges, changes). They are numbers, so they are not apostrophe-guarded. */
const NUMERIC: ReadonlySet<number> = new Set(['Value', 'Your range low', 'Your range high', 'Change', 'Change %'].map((n) => CSV_HEADER.indexOf(n as (typeof CSV_HEADER)[number])));
const NUMBER_TEXT = /^-?\d+(?:[.,]\d+)?$/;

function cell(value: string, column: number): string {
  return NUMERIC.has(column) && NUMBER_TEXT.test(value) ? value : csvCell(value);
}

export interface CsvData {
  readonly persons: readonly Person[];
  readonly tests: readonly Test[];
  readonly results: readonly Result[];
  readonly medications: readonly Medication[];
}

const blank = (): string[] => CSV_HEADER.map(() => '');

function setter(row: string[]): (name: (typeof CSV_HEADER)[number], value: string) => void {
  return (name, value) => { row[CSV_HEADER.indexOf(name)] = value; };
}

function resultRows(test: Test, personName: string, results: readonly Result[]): string[][] {
  return annotate(test, results.filter((r) => r.testId === test.id)).map((v) => {
    const row = blank();
    const set = setter(row);
    set('Type', 'Result'); set('Person', personName); set('Name', test.name); set('Date', v.result.date);
    set('Value', formatValue(v.result.mantissa, test.decimals)); set('Unit', v.result.unit);
    set('Your range low', test.low === null ? '' : formatValue(test.low, test.decimals));
    set('Your range high', test.high === null ? '' : formatValue(test.high, test.decimals));
    set('Against your range', BAND_LABELS[v.band]);
    set('Change', v.change ? formatValue(v.change.delta, test.decimals) : '');
    set('Change %', v.change && v.change.bps !== null ? formatBps(v.change.bps) : '');
    set('Lab', v.result.lab); set('Note', v.result.note);
    return row;
  });
}

function medicationRows(meds: readonly Medication[], personName: string): string[][] {
  return medicationEvents(meds).map((e) => {
    const med = meds.find((m) => m.id === e.medicationId);
    const row = blank();
    const set = setter(row);
    set('Type', `Medication ${EVENT_LABELS[e.kind].toLowerCase()}`); set('Person', personName); set('Name', e.name); set('Date', e.date);
    if (e.doseMantissa !== null && e.doseDecimals !== null) set('Value', formatValue(e.doseMantissa, e.doseDecimals));
    set('Unit', e.doseUnit); set('Note', med?.schedule ?? '');
    return row;
  });
}

/** One sheet with a Type column: results, then medication starts, dose changes and stops. Plain "." decimals. */
export function toCSV(d: CsvData): string {
  const rows: string[][] = [[...CSV_HEADER]];
  for (const person of d.persons) {
    const name = person.name || 'Me';
    for (const test of d.tests.filter((t) => t.personId === person.id)) rows.push(...resultRows(test, name, d.results));
    rows.push(...medicationRows(d.medications.filter((m) => m.personId === person.id), name));
  }
  return rows.map((r, i) => r.map((v, c) => (i === 0 ? csvCell(v) : cell(v, c))).join(',')).join('\r\n') + '\r\n';
}
