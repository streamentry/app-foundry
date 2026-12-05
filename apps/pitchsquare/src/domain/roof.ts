/**
 * Roof geometry. Every figure follows from published geometry applied to the owner's entries:
 *   slope factor = sqrt(rise^2 + 144) / 12
 *   sloped area  = footprint length x width x slope factor
 *   squares      = sloped area / 100 sq ft
 * Rounding is explicit: each plane's sloped area rounds half up to 0.01 sq ft, totals add the rounded
 * planes, squares round half up to 0.01, and bundles round up to the next whole bundle.
 */
import type { Job, LinearKey, Plane } from './model.ts';
import { ceilDiv, roundDiv } from './text.ts';
import { formatCenti, formatLength, type UnitSystem } from './units.ts';

/** sqrt(rise^2 + 144) / 12 as a number, for display and audit. */
export function slopeFactor(rise: number): number {
  return Math.sqrt(rise * rise + 144) / 12;
}

/** Footprint area in hundredths of a square foot, rounded half up. */
export function footprintAreaCs(lengthT: number, widthT: number): number {
  return roundDiv(lengthT * widthT, 144);
}

/** Sloped area of one plane in hundredths of a square foot, rounded half up. */
export function slopedAreaCs(plane: Pick<Plane, 'lengthT' | 'widthT' | 'rise'>): number {
  const hyp2 = plane.rise * plane.rise + 144;
  const hyp = Math.sqrt(hyp2);
  const base = plane.lengthT * plane.widthT;
  // Perfect-square hypotenuses (rises of 0, 5, 9 and 16 in 12) stay in exact integer arithmetic.
  if (Number.isInteger(hyp)) return roundDiv(base * hyp, 12 * 144);
  return Math.round((base * hyp) / (12 * 144));
}

export interface LinearTotals {
  readonly eavesT: number;
  readonly rakesT: number;
  readonly ridgesT: number;
  readonly hipsT: number;
  readonly valleysT: number;
  readonly starterT: number;
  readonly ridgeCapT: number;
  readonly eavesRakesT: number;
}

export interface RoofTotals {
  readonly planeCount: number;
  readonly areaCs: number;
  readonly squaresCenti: number;
  readonly squaresWasteCenti: number;
  readonly bundles: number;
  readonly linear: LinearTotals;
}

export function linearTotals(job: Pick<Job, LinearKey>): LinearTotals {
  return {
    eavesT: job.eavesT, rakesT: job.rakesT, ridgesT: job.ridgesT, hipsT: job.hipsT, valleysT: job.valleysT,
    starterT: job.eavesT + job.rakesT, ridgeCapT: job.ridgesT + job.hipsT, eavesRakesT: job.eavesT + job.rakesT,
  };
}

/** Squares with waste, from the total area: area x (1 + waste) / 100, rounded half up to 0.01. */
export function squaresWithWasteCenti(areaCs: number, wasteBp: number): number {
  return roundDiv(areaCs * (10_000 + wasteBp), 1_000_000);
}

/** Whole bundles: squares with waste x bundles per square, rounded up. */
export function bundleCount(squaresWasteCenti: number, bundlesTenths: number): number {
  return ceilDiv(squaresWasteCenti * bundlesTenths, 1000);
}

export function roofTotals(job: Job, planes: readonly Plane[]): RoofTotals {
  const areaCs = planes.reduce((sum, p) => sum + slopedAreaCs(p), 0);
  const squaresWasteCenti = squaresWithWasteCenti(areaCs, job.wasteBp);
  return {
    planeCount: planes.length,
    areaCs,
    squaresCenti: roundDiv(areaCs, 100),
    squaresWasteCenti,
    bundles: bundleCount(squaresWasteCenti, job.bundlesTenths),
    linear: linearTotals(job),
  };
}

/** Footprint-to-sloped audit text for one plane, e.g. "30 ft x 20 ft = 600.00 sq ft x 1.1180 = 670.82 sq ft". */
export function planeFormula(plane: Pick<Plane, 'lengthT' | 'widthT' | 'rise'>, units: UnitSystem, locale?: string): string {
  const foot = footprintAreaCs(plane.lengthT, plane.widthT);
  const factor = formatFactor(plane.rise, locale);
  return `${formatLength(plane.lengthT, units, locale)} × ${formatLength(plane.widthT, units, locale)} = ${formatCenti(foot, locale)} sq ft × ${factor} = ${formatCenti(slopedAreaCs(plane), locale)} sq ft`;
}

/** Slope factor to 4 decimals in the locale's number format, matching the areas shown beside it. */
export function formatFactor(rise: number, locale?: string): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 4, maximumFractionDigits: 4, useGrouping: false }).format(slopeFactor(rise));
}

export function pitchLabel(rise: number): string {
  return rise === 0 ? 'Flat' : `${rise} in 12`;
}

/** Audit lines for the totals block. */
export function totalsFormulas(job: Job, totals: RoofTotals, locale?: string): readonly string[] {
  const waste = `${job.wasteBp / 100} %`;
  return [
    `Squares = ${formatCenti(totals.areaCs, locale)} sq ft ÷ 100 = ${formatCenti(totals.squaresCenti, locale)}`,
    `With waste = ${formatCenti(totals.areaCs, locale)} × (1 + ${waste}) ÷ 100 = ${formatCenti(totals.squaresWasteCenti, locale)} squares`,
    `Bundles = ${formatCenti(totals.squaresWasteCenti, locale)} × ${job.bundlesTenths / 10} per square, rounded up = ${totals.bundles}`,
  ];
}
