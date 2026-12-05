/**
 * Strict validators for data that crosses a boundary: the local database and restored backup files.
 * Every function throws a RangeError with a plain-language message and never returns partial data.
 */
import { CALC_KINDS, type Calculation, type CalcKind, type InputLine, type OutputLine, type Verdict } from './calc.ts';

export const MAX_TEXT = 200;
export const MAX_LINES = 20;

export function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Record<string, unknown>;
}

export function str(r: Record<string, unknown>, key: string, max = MAX_TEXT): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Field ${key} is missing or not text`);
  if (v.length > max) throw new RangeError(`Field ${key} is too long`);
  return v;
}

function finite(r: Record<string, unknown>, key: string): number {
  const v = r[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new RangeError(`Field ${key} is not a number`);
  return v;
}

function nullableFinite(r: Record<string, unknown>, key: string): number | null {
  return r[key] === null ? null : finite(r, key);
}

function list(r: Record<string, unknown>, key: string, max: number): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError(`Field ${key} is not a list`);
  if (v.length > max) throw new RangeError(`Field ${key} has too many entries`);
  return v;
}

export function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}

export function assertId(value: string, label: string): string {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new RangeError(`${label} id is not valid`);
  return value;
}

export function assertIso(value: string, label: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value) || Number.isNaN(Date.parse(value))) throw new RangeError(`${label} date is not valid`);
  return value;
}

function inputLine(v: unknown): InputLine {
  const r = asRecord(v, 'Input line');
  return { label: str(r, 'label', 60), entered: str(r, 'entered', 60), value: nullableFinite(r, 'value'), unit: str(r, 'unit', 20) };
}

function outputLine(v: unknown): OutputLine {
  const r = asRecord(v, 'Result line');
  if (typeof r.primary !== 'boolean') throw new RangeError('Field primary is not true or false');
  return {
    label: str(r, 'label', 60), symbol: str(r, 'symbol', 20), value: finite(r, 'value'), unit: str(r, 'unit', 20),
    shown: str(r, 'shown', 40), exact: str(r, 'exact', 40), formula: str(r, 'formula'), substitution: str(r, 'substitution', 400),
    rounding: str(r, 'rounding', 400), primary: r.primary,
  };
}

/** Validates one saved calculation snapshot. */
export function validateCalculation(raw: unknown): Calculation {
  const r = asRecord(raw, 'Calculation');
  const kind = r.kind;
  if (typeof kind !== 'string' || !(CALC_KINDS as readonly string[]).includes(kind)) throw new RangeError('Calculation type is not recognised');
  const verdict = r.verdict;
  if (verdict !== null && verdict !== 'within' && verdict !== 'over') throw new RangeError('Calculation verdict is not valid');
  const outputs = list(r, 'outputs', MAX_LINES).map(outputLine);
  if (outputs.length === 0) throw new RangeError('A calculation needs at least one result');
  return {
    kind: kind as CalcKind,
    inputs: list(r, 'inputs', MAX_LINES).map(inputLine),
    outputs,
    verdict: verdict as Verdict | null,
    basis: str(r, 'basis', 300),
  };
}

export function parseCalculationJson(text: string): Calculation {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new RangeError('A saved calculation could not be read'); }
  return validateCalculation(raw);
}
