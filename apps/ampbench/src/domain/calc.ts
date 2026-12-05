/**
 * Calculation model shared by every AmpBench calculator. A calculation is a snapshot: the inputs as entered,
 * and for every result its formula, the substituted values and the rounding step, so it can be audited later.
 */
import { formatExact, formatSig, plain } from './numbers.ts';

export const CALC_KINDS = ['ohm', 'vdrop', 'awg'] as const;
export type CalcKind = (typeof CALC_KINDS)[number];

export const KIND_LABELS: Readonly<Record<CalcKind, string>> = {
  ohm: "Ohm's law and power",
  vdrop: 'Voltage drop',
  awg: 'Circular mils / AWG',
};

export interface InputLine {
  readonly label: string;
  /** Exactly what the user typed (trimmed), or the option name for a choice. */
  readonly entered: string;
  /** Parsed number, or null for a choice such as the system type. */
  readonly value: number | null;
  readonly unit: string;
}

export interface OutputLine {
  readonly label: string;
  readonly symbol: string;
  readonly value: number;
  readonly unit: string;
  /** Value rounded to 3 significant figures. */
  readonly shown: string;
  /** Value to 10 significant figures. */
  readonly exact: string;
  readonly formula: string;
  readonly substitution: string;
  /** The rounding step, e.g. "VD = 7.77444 V → 7.77 V (3 significant figures)". */
  readonly rounding: string;
  /** Primary results are shown at hero size. */
  readonly primary: boolean;
}

export type Verdict = 'within' | 'over';

export const VERDICT_TEXT: Readonly<Record<Verdict, string>> = {
  within: 'WITHIN YOUR LIMIT',
  over: 'OVER YOUR LIMIT',
};

export interface Calculation {
  readonly kind: CalcKind;
  readonly inputs: readonly InputLine[];
  readonly outputs: readonly OutputLine[];
  readonly verdict: Verdict | null;
  /** Where the formulas come from, in words. */
  readonly basis: string;
}

export type CalcResult =
  | { readonly status: 'incomplete'; readonly message: string }
  | { readonly status: 'invalid'; readonly message: string; readonly fieldErrors: Readonly<Record<string, string>> }
  | { readonly status: 'ok'; readonly calculation: Calculation };

export interface OutputSpec {
  readonly label: string;
  readonly symbol: string;
  readonly unit: string;
  readonly value: number;
  readonly formula: string;
  readonly substitution: string;
  readonly primary?: boolean;
}

/** Builds one result line, including its rounding step. Throws if the value is not finite. */
export function makeOutput(spec: OutputSpec): OutputLine {
  if (!Number.isFinite(spec.value)) throw new RangeError(`${spec.label} is not a finite number`);
  const shown = formatSig(spec.value, 3);
  const six = plain(spec.value);
  const unit = spec.unit ? ` ${spec.unit}` : '';
  const rounding = six === shown
    ? `${spec.symbol} = ${shown}${unit}`
    : `${spec.symbol} = ${six}${unit} → ${shown}${unit} (3 significant figures)`;
  return {
    label: spec.label, symbol: spec.symbol, value: spec.value, unit: spec.unit, shown,
    exact: formatExact(spec.value), formula: spec.formula, substitution: spec.substitution, rounding,
    primary: spec.primary ?? false,
  };
}

export const incomplete = (message: string): CalcResult => ({ status: 'incomplete', message });

export const invalid = (message: string, fieldErrors: Readonly<Record<string, string>> = {}): CalcResult => ({
  status: 'invalid', message, fieldErrors,
});

/** Every line of working, in order: formula, substitution, rounding. */
export function workingLines(outputs: readonly OutputLine[]): string[] {
  return outputs.flatMap((o) => [o.formula, o.substitution, o.rounding]);
}

export function suggestTitle(calc: Calculation): string {
  const primary = calc.outputs.find((o) => o.primary) ?? calc.outputs[0];
  const input = (label: string) => calc.inputs.find((i) => i.label === label);
  if (calc.kind === 'vdrop') {
    const current = input('Load current');
    const size = input('Conductor size');
    const parts = ['Voltage drop', current ? `${current.entered} A` : '', size ? size.entered : ''].filter(Boolean);
    return parts.join(' · ');
  }
  if (calc.kind === 'awg') {
    const size = input('Conductor size');
    return size ? `Circular mils · ${size.entered} ${size.unit}` : 'Circular mils';
  }
  return primary ? `Ohm's law · ${primary.symbol} = ${primary.shown} ${primary.unit}` : "Ohm's law";
}
