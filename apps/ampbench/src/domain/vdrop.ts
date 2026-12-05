/**
 * Conductor voltage drop from the resistive formula VD = 2·K·I·L ÷ CM (single-phase, two-wire) or
 * VD = √3·K·I·L ÷ CM (three-phase). K is an editable constant in ohm-circular-mils per foot; the defaults are
 * common textbook values near 75 °C. The optional % limit is entered by the user; there is no built-in limit.
 */
import { parseConductorSize, SIZE_ERROR, sizeOutputs, type ConductorSize } from './awg.ts';
import {
  incomplete, invalid, makeOutput, type CalcResult, type InputLine, type OutputLine, type Verdict,
} from './calc.ts';
import type { DecimalSeparator } from './decimalInput.ts';
import { plain, readPositive } from './numbers.ts';

export type VDropSystem = 'single' | 'three';
export type Material = 'copper' | 'aluminium';
export type SizeMode = 'size' | 'cm';
export type LengthUnit = 'ft' | 'm';

export const K_DEFAULTS: Readonly<Record<Material, number>> = { copper: 12.9, aluminium: 21.2 };
export const K_UNIT = 'Ω·cmil/ft';
export const METRES_PER_FOOT = 0.3048;

export const SYSTEM_LABELS: Readonly<Record<VDropSystem, string>> = { single: 'Single-phase, two-wire', three: 'Three-phase' };
export const MATERIAL_LABELS: Readonly<Record<Material, string>> = { copper: 'Copper', aluminium: 'Aluminium' };

export interface VDropInput {
  readonly system: VDropSystem;
  readonly material: Material;
  readonly k: string;
  readonly sizeMode: SizeMode;
  readonly size: string;
  readonly cm: string;
  readonly lengthUnit: LengthUnit;
  readonly length: string;
  readonly current: string;
  readonly voltage: string;
  readonly limit: string;
}

export const VDROP_BASIS = 'Resistive voltage-drop formula using the K constant you set. Steady current, ignores reactance, temperature correction and parallel runs.';

interface Conductor {
  readonly outputs: OutputLine[];
  readonly cm: number;
  readonly input: InputLine;
}

function readConductor(raw: VDropInput, errors: Record<string, string>, decimalSep: DecimalSeparator): Conductor | null {
  if (raw.sizeMode === 'cm') {
    const r = readPositive(raw.cm, decimalSep);
    if (r.error) errors.cm = r.error;
    if (r.value === null) return null;
    return { cm: r.value, outputs: [], input: { label: 'Conductor circular mils', entered: raw.cm.trim(), value: r.value, unit: 'cmil' } };
  }
  if (raw.size.trim() === '') return null;
  let size: ConductorSize;
  try { size = parseConductorSize(raw.size); } catch (e: unknown) {
    errors.size = e instanceof Error ? e.message : SIZE_ERROR;
    return null;
  }
  const { cm, outputs } = sizeOutputs(size, false);
  const unit = size.kind === 'awg' ? 'AWG' : 'kcmil';
  const value = size.kind === 'awg' ? size.n : size.kcmil;
  return { cm, outputs, input: { label: 'Conductor size', entered: raw.size.trim(), value, unit } };
}

function readLimit(text: string, errors: Record<string, string>, decimalSep: DecimalSeparator): number | null {
  const r = readPositive(text, decimalSep);
  if (r.error) errors.limit = r.error;
  else if (r.value !== null && r.value > 100) errors.limit = 'A limit above 100 % is not meaningful.';
  return r.value;
}

function lengthOutput(lengthM: number): OutputLine {
  return makeOutput({
    label: 'Length in feet', symbol: 'L', unit: 'ft', value: lengthM / METRES_PER_FOOT,
    formula: 'L(ft) = L(m) ÷ 0.3048', substitution: `L = ${plain(lengthM)} ÷ ${METRES_PER_FOOT}`,
  });
}

interface Numbers {
  readonly k: number; readonly length: number; readonly current: number; readonly voltage: number; readonly limit: number | null;
}

function dropOutputs(system: VDropSystem, n: Numbers, cm: number, lengthFt: number): OutputLine[] {
  const factor = system === 'single' ? 2 : Math.sqrt(3);
  const factorText = system === 'single' ? '2' : '√3';
  const vd = (factor * n.k * n.current * lengthFt) / cm;
  const pct = (vd / n.voltage) * 100;
  return [
    makeOutput({
      label: 'Voltage drop', symbol: 'VD', unit: 'V', value: vd, primary: true,
      formula: `VD = ${factorText} × K × I × L ÷ CM`,
      substitution: `VD = ${factorText} × ${plain(n.k)} × ${plain(n.current)} × ${plain(lengthFt)} ÷ ${plain(cm)}`,
    }),
    makeOutput({
      label: 'Percent drop', symbol: '%VD', unit: '%', value: pct, primary: true,
      formula: '%VD = VD ÷ V × 100', substitution: `%VD = ${plain(vd)} ÷ ${plain(n.voltage)} × 100`,
    }),
    makeOutput({
      label: 'Voltage at the load', symbol: 'V(load)', unit: 'V', value: n.voltage - vd,
      formula: 'V(load) = V − VD', substitution: `V(load) = ${plain(n.voltage)} − ${plain(vd)}`,
    }),
  ];
}

function inputLines(raw: VDropInput, n: Numbers, conductor: Conductor): InputLine[] {
  const lines: InputLine[] = [
    { label: 'System', entered: SYSTEM_LABELS[raw.system], value: null, unit: '' },
    conductor.input,
    { label: `K (${MATERIAL_LABELS[raw.material].toLowerCase()})`, entered: raw.k.trim(), value: n.k, unit: K_UNIT },
    { label: 'One-way length', entered: raw.length.trim(), value: n.length, unit: raw.lengthUnit },
    { label: 'Load current', entered: raw.current.trim(), value: n.current, unit: 'A' },
    { label: 'Source voltage', entered: raw.voltage.trim(), value: n.voltage, unit: 'V' },
  ];
  return n.limit === null ? lines : [...lines, { label: 'Your limit', entered: raw.limit.trim(), value: n.limit, unit: '%' }];
}

const MISSING_LABELS: readonly (readonly [keyof VDropInput, string])[] = [
  ['k', 'K constant'], ['length', 'length'], ['current', 'current'], ['voltage', 'source voltage'],
];

export function solveVDrop(raw: VDropInput, decimalSep: DecimalSeparator = '.'): CalcResult {
  const errors: Record<string, string> = {};
  const k = readPositive(raw.k, decimalSep);
  const length = readPositive(raw.length, decimalSep);
  const current = readPositive(raw.current, decimalSep);
  const voltage = readPositive(raw.voltage, decimalSep);
  if (k.error) errors.k = k.error;
  if (length.error) errors.length = length.error;
  if (current.error) errors.current = current.error;
  if (voltage.error) errors.voltage = voltage.error;
  const limit = readLimit(raw.limit, errors, decimalSep);
  const conductor = readConductor(raw, errors, decimalSep);
  if (Object.keys(errors).length > 0) return invalid('Fix the highlighted entries.', errors);

  const readings = { k: k.value, length: length.value, current: current.value, voltage: voltage.value };
  const missing = MISSING_LABELS.filter(([key]) => (readings as Record<string, number | null>)[key] === null).map(([, l]) => l);
  if (!conductor) missing.unshift(raw.sizeMode === 'cm' ? 'circular mils' : 'conductor size');
  if (missing.length > 0 || k.value === null || length.value === null || current.value === null || voltage.value === null || !conductor) {
    return incomplete(`Still needed: ${missing.join(', ')}.`);
  }
  const n: Numbers = { k: k.value, length: length.value, current: current.value, voltage: voltage.value, limit };
  const lengthFt = raw.lengthUnit === 'm' ? n.length / METRES_PER_FOOT : n.length;
  const drop = dropOutputs(raw.system, n, conductor.cm, lengthFt);
  const vd = drop[0]?.value ?? 0;
  if (vd >= n.voltage) return invalid('The calculated drop is as large as the source voltage. Check the size, length and current.');
  const pct = drop[1]?.value ?? 0;
  const verdict: Verdict | null = limit === null ? null : pct <= limit ? 'within' : 'over';
  const lengthLines = raw.lengthUnit === 'm' ? [lengthOutput(n.length)] : [];
  return {
    status: 'ok',
    calculation: {
      kind: 'vdrop', inputs: inputLines(raw, n, conductor), verdict, basis: VDROP_BASIS,
      outputs: [...conductor.outputs, ...lengthLines, ...drop],
    },
  };
}
