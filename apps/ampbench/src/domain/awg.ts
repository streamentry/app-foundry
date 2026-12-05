/**
 * Conductor size geometry. AWG sizes follow a geometric progression between 0.005 in (size 36) and
 * 0.46 in (size 4/0): d = 0.005 in × 92^((36 − n) ÷ 39). One circular mil is the area of a circle 0.001 in
 * across, so CM = (1000 × d)². These are the formulas only; no size tables are stored.
 */
import { incomplete, invalid, makeOutput, type CalcResult, type OutputLine } from './calc.ts';
import { plain } from './numbers.ts';

export const AWG_MIN = -3; // 4/0
export const AWG_MAX = 40;
export const KCMIL_MIN = 250;
export const KCMIL_MAX = 1000;
/** Square millimetres in one circular mil: π ÷ 4 × (0.0254 mm)². */
export const MM2_PER_CMIL = (Math.PI / 4) * 0.0254 ** 2;

export type ConductorSize =
  | { readonly kind: 'awg'; readonly n: number }
  | { readonly kind: 'kcmil'; readonly kcmil: number };

export const SIZE_ERROR = 'Enter an AWG size from 4/0 to 40, or 250 to 1000 kcmil.';

/** "4/0" for n = -3 down to "1/0" for n = 0; plain number above that. */
export function awgLabel(n: number): string {
  return n >= 1 ? String(n) : `${1 - n}/0`;
}

/** Accepts "12", "#12", "4/0", "0000", "250", "250 kcmil". Throws a RangeError otherwise. */
export function parseConductorSize(text: string): ConductorSize {
  const t = text.trim().toLowerCase().replace(/^#/, '').replace(/\s*(awg|kcmil|mcm)$/, '');
  const slash = /^([1-4])\/0$/.exec(t);
  if (slash?.[1]) return { kind: 'awg', n: 1 - Number(slash[1]) };
  if (/^0{1,4}$/.test(t)) return { kind: 'awg', n: t.length === 1 ? 0 : 1 - t.length };
  if (!/^\d+(\.\d+)?$/.test(t)) throw new RangeError(SIZE_ERROR);
  const v = Number(t);
  if (Number.isInteger(v) && v >= 1 && v <= AWG_MAX) return { kind: 'awg', n: v };
  if (v >= KCMIL_MIN && v <= KCMIL_MAX) return { kind: 'kcmil', kcmil: v };
  throw new RangeError(SIZE_ERROR);
}

export const awgDiameterInches = (n: number): number => 0.005 * 92 ** ((36 - n) / 39);
export const awgCircularMils = (n: number): number => (1000 * awgDiameterInches(n)) ** 2;

const signed = (n: number): string => (n < 0 ? `(−${-n})` : String(n));

/** The diameter and circular-mil lines for a size, each with formula, substitution and rounding. */
export function sizeOutputs(size: ConductorSize, primaryCm: boolean): { cm: number; outputs: OutputLine[] } {
  if (size.kind === 'kcmil') {
    const cm = size.kcmil * 1000;
    const d = Math.sqrt(cm) / 1000;
    return {
      cm,
      outputs: [
        makeOutput({ label: 'Circular mils', symbol: 'CM', unit: 'cmil', value: cm, primary: primaryCm,
          formula: 'CM = kcmil × 1000', substitution: `CM = ${plain(size.kcmil)} × 1000` }),
        makeOutput({ label: 'Diameter', symbol: 'd', unit: 'in', value: d,
          formula: 'd = √CM ÷ 1000', substitution: `d = √${plain(cm)} ÷ 1000` }),
      ],
    };
  }
  const d = awgDiameterInches(size.n);
  const cm = (1000 * d) ** 2;
  return {
    cm,
    outputs: [
      makeOutput({ label: 'Diameter', symbol: 'd', unit: 'in', value: d,
        formula: 'd = 0.005 in × 92^((36 − n) ÷ 39)', substitution: `d = 0.005 × 92^((36 − ${signed(size.n)}) ÷ 39), n = ${size.n} (${awgLabel(size.n)})` }),
      makeOutput({ label: 'Circular mils', symbol: 'CM', unit: 'cmil', value: cm, primary: primaryCm,
        formula: 'CM = (1000 × d)²', substitution: `CM = (1000 × ${plain(d)})²` }),
    ],
  };
}

export const AWG_BASIS = 'AWG geometric definition (the ASTM B258 formula). Calculated from the formula; no size tables are used.';

/** Circular mils, diameter and area for one conductor size. */
export function solveAwg(sizeText: string): CalcResult {
  if (sizeText.trim() === '') return incomplete('Enter a conductor size such as 12, 4/0 or 250.');
  let size: ConductorSize;
  try { size = parseConductorSize(sizeText); } catch (e: unknown) {
    const message = e instanceof Error ? e.message : SIZE_ERROR;
    return invalid(message, { size: message });
  }
  const { cm, outputs } = sizeOutputs(size, true);
  const kcmil = makeOutput({ label: 'Thousand circular mils', symbol: 'kcmil', unit: 'kcmil', value: cm / 1000,
    formula: 'kcmil = CM ÷ 1000', substitution: `kcmil = ${plain(cm)} ÷ 1000` });
  const area = makeOutput({ label: 'Cross-section area', symbol: 'A', unit: 'mm²', value: cm * MM2_PER_CMIL,
    formula: 'A = CM × (π ÷ 4) × (0.0254 mm)²', substitution: `A = ${plain(cm)} × ${plain(MM2_PER_CMIL)} mm²` });
  const entered = sizeText.trim();
  return {
    status: 'ok',
    calculation: {
      kind: 'awg',
      inputs: [{ label: 'Conductor size', entered, value: size.kind === 'awg' ? size.n : size.kcmil, unit: size.kind === 'awg' ? 'AWG' : 'kcmil' }],
      outputs: [...outputs, kcmil, area],
      verdict: null,
      basis: AWG_BASIS,
    },
  };
}
