/**
 * Ohm's law and power: enter any two of V, I, R, P and the other two are worked out with the formula shown.
 */
import { incomplete, invalid, makeOutput, type CalcResult, type InputLine, type OutputLine } from './calc.ts';
import type { DecimalSeparator } from './decimalInput.ts';
import { plain, readPositive } from './numbers.ts';

export type OhmSymbol = 'V' | 'I' | 'R' | 'P';
export const OHM_SYMBOLS: readonly OhmSymbol[] = ['V', 'I', 'R', 'P'];

export interface OhmInput {
  readonly v: string;
  readonly i: string;
  readonly r: string;
  readonly p: string;
}

const NAMES: Readonly<Record<OhmSymbol, string>> = { V: 'Voltage', I: 'Current', R: 'Resistance', P: 'Power' };
export const OHM_UNITS: Readonly<Record<OhmSymbol, string>> = { V: 'V', I: 'A', R: 'Ω', P: 'W' };

type Given = Readonly<Record<OhmSymbol, number>>;
type Text = Readonly<Record<OhmSymbol, string>>;

interface Rule {
  readonly target: OhmSymbol;
  readonly formula: string;
  readonly sub: (s: Text) => string;
  readonly compute: (g: Given) => number;
}

/** One formula per solved quantity, keyed by the pair the user entered. */
const RULES: Readonly<Record<string, readonly Rule[]>> = {
  VI: [
    { target: 'R', formula: 'R = V ÷ I', sub: (s) => `R = ${s.V} ÷ ${s.I}`, compute: (g) => g.V / g.I },
    { target: 'P', formula: 'P = V × I', sub: (s) => `P = ${s.V} × ${s.I}`, compute: (g) => g.V * g.I },
  ],
  VR: [
    { target: 'I', formula: 'I = V ÷ R', sub: (s) => `I = ${s.V} ÷ ${s.R}`, compute: (g) => g.V / g.R },
    { target: 'P', formula: 'P = V² ÷ R', sub: (s) => `P = ${s.V}² ÷ ${s.R}`, compute: (g) => g.V ** 2 / g.R },
  ],
  VP: [
    { target: 'I', formula: 'I = P ÷ V', sub: (s) => `I = ${s.P} ÷ ${s.V}`, compute: (g) => g.P / g.V },
    { target: 'R', formula: 'R = V² ÷ P', sub: (s) => `R = ${s.V}² ÷ ${s.P}`, compute: (g) => g.V ** 2 / g.P },
  ],
  IR: [
    { target: 'V', formula: 'V = I × R', sub: (s) => `V = ${s.I} × ${s.R}`, compute: (g) => g.I * g.R },
    { target: 'P', formula: 'P = I² × R', sub: (s) => `P = ${s.I}² × ${s.R}`, compute: (g) => g.I ** 2 * g.R },
  ],
  IP: [
    { target: 'V', formula: 'V = P ÷ I', sub: (s) => `V = ${s.P} ÷ ${s.I}`, compute: (g) => g.P / g.I },
    { target: 'R', formula: 'R = P ÷ I²', sub: (s) => `R = ${s.P} ÷ ${s.I}²`, compute: (g) => g.P / g.I ** 2 },
  ],
  RP: [
    { target: 'V', formula: 'V = √(P × R)', sub: (s) => `V = √(${s.P} × ${s.R})`, compute: (g) => Math.sqrt(g.P * g.R) },
    { target: 'I', formula: 'I = √(P ÷ R)', sub: (s) => `I = √(${s.P} ÷ ${s.R})`, compute: (g) => Math.sqrt(g.P / g.R) },
  ],
};

const FIELD_KEYS: Readonly<Record<OhmSymbol, keyof OhmInput>> = { V: 'v', I: 'i', R: 'r', P: 'p' };

function solveOutputs(pair: readonly OhmSymbol[], given: Given): OutputLine[] {
  const rules = RULES[pair.join('')] ?? [];
  const text: Text = {
    V: plain(given.V), I: plain(given.I), R: plain(given.R), P: plain(given.P),
  };
  return rules.map((rule) => makeOutput({
    label: NAMES[rule.target], symbol: rule.target, unit: OHM_UNITS[rule.target], primary: true,
    value: rule.compute(given), formula: rule.formula, substitution: rule.sub(text),
  }));
}

export const OHM_BASIS = "Ohm's law (V = I × R) and the power relation (P = V × I), combined as needed. Resistive, steady values.";

export function solveOhm(raw: OhmInput, decimalSep: DecimalSeparator = '.'): CalcResult {
  const readings = OHM_SYMBOLS.map((s) => ({ s, text: raw[FIELD_KEYS[s]].trim(), reading: readPositive(raw[FIELD_KEYS[s]], decimalSep) }));
  const errors = Object.fromEntries(
    readings.filter((r) => r.reading.error).map((r) => [FIELD_KEYS[r.s], r.reading.error ?? '']),
  );
  if (Object.keys(errors).length > 0) return invalid('Fix the highlighted entries.', errors);
  const entered = readings.filter((r) => r.reading.value !== null);
  if (entered.length < 2) return incomplete('Enter any two of voltage, current, resistance and power.');
  if (entered.length > 2) {
    return invalid('Enter exactly two values. The other two are worked out from them, so clear one field.');
  }
  const pair = entered.map((r) => r.s);
  const given: Given = { V: 0, I: 0, R: 0, P: 0, ...Object.fromEntries(entered.map((r) => [r.s, r.reading.value ?? 0])) };
  const inputs: InputLine[] = entered.map((r) => ({
    label: NAMES[r.s], entered: r.text, value: r.reading.value, unit: OHM_UNITS[r.s],
  }));
  return {
    status: 'ok',
    calculation: { kind: 'ohm', inputs, outputs: solveOutputs(pair, given), verdict: null, basis: OHM_BASIS },
  };
}
