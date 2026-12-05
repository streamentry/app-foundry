/**
 * CoilNote arithmetic. Three subtractions, each shown with its formula and the substituted values:
 *   Superheat  = suction line temp − suction saturation temp
 *   Subcooling = liquid saturation temp − liquid line temp
 *   Split      = return air temp − supply air temp
 * Differences are taken on the numbers as displayed (rounded to 0.1 in the display unit), so the working on
 * screen always adds up by hand. Status is judged on those same displayed numbers against the user's targets.
 */
import type { Equipment, Reading, ReadingKey, Targets, Visit } from './model.ts';
import { compareVisitsNewestFirst } from './model.ts';
import {
  displayTenths, spokenTenths, toDisplayDelta, toDisplayTemp, UNIT_LABEL, wrapNegative, type TempUnit,
} from './units.ts';

export const METRICS = ['superheat', 'subcooling', 'split'] as const;
export type Metric = (typeof METRICS)[number];

export type Status = 'within' | 'high' | 'low' | 'noTarget' | 'needsInput';

export const STATUS_WORD: Readonly<Record<Status, string>> = {
  within: 'WITHIN TARGET',
  high: 'HIGH',
  low: 'LOW',
  noTarget: 'NO TARGET SET',
  needsInput: 'NEEDS INPUT',
};

interface MetricSpec {
  readonly label: string;
  readonly formula: string;
  readonly spoken: string;
  /** Minuend and subtrahend keys of the subtraction. */
  readonly from: ReadingKey;
  readonly minus: ReadingKey;
  readonly needsBoth: string;
  readonly needsFrom: string;
  readonly needsMinus: string;
}

const SPECS: Readonly<Record<Metric, MetricSpec>> = {
  superheat: {
    label: 'Superheat',
    formula: 'Superheat = suction line temp − suction saturation temp',
    spoken: 'Superheat equals suction line temp minus suction saturation temp',
    from: 'suctionLine', minus: 'suctionSat',
    needsBoth: '— needs suction sat + line temp', needsFrom: '— needs suction line temp', needsMinus: '— needs suction sat temp',
  },
  subcooling: {
    label: 'Subcooling',
    formula: 'Subcooling = liquid saturation temp − liquid line temp',
    spoken: 'Subcooling equals liquid saturation temp minus liquid line temp',
    from: 'liquidSat', minus: 'liquidLine',
    needsBoth: '— needs liquid sat + line temp', needsFrom: '— needs liquid sat temp', needsMinus: '— needs liquid line temp',
  },
  split: {
    label: 'Temperature split',
    formula: 'Split = return air temp − supply air temp',
    spoken: 'Split equals return air temp minus supply air temp',
    from: 'returnAir', minus: 'supplyAir',
    needsBoth: '— needs return + supply air temp', needsFrom: '— needs return air temp', needsMinus: '— needs supply air temp',
  },
};

export interface CalcResult {
  readonly metric: Metric;
  readonly label: string;
  readonly formula: string;
  /** Result in tenths of a degree in the display unit, or null while an input is missing. */
  readonly shown: number | null;
  readonly status: Status;
  readonly word: string;
  /** "52.0 − 41.0 = 11.0 °F", or null while an input is missing. */
  readonly working: string | null;
  /** Why there is no number yet, e.g. "— needs suction sat + line temp". */
  readonly needs: string | null;
  /** The user's target as text, e.g. "Target 12.0 ± 5.0 °F", or null when none is set. */
  readonly targetText: string | null;
  /** Complete sentence for screen readers. */
  readonly spoken: string;
}

function classify(metric: Metric, shown: number, targets: Targets, unit: TempUnit): { status: Status; targetText: string | null } {
  const u = UNIT_LABEL[unit];
  if (metric === 'split') {
    if (!targets.split) return { status: 'noTarget', targetText: null };
    const min = toDisplayDelta(targets.split.min, unit);
    const max = toDisplayDelta(targets.split.max, unit);
    const status: Status = shown < min ? 'low' : shown > max ? 'high' : 'within';
    return { status, targetText: `Target ${displayTenths(min)} to ${displayTenths(max)} ${u}` };
  }
  const band = metric === 'superheat' ? targets.superheat : targets.subcooling;
  if (!band) return { status: 'noTarget', targetText: null };
  const target = toDisplayDelta(band.target, unit);
  const tolerance = toDisplayDelta(band.tolerance, unit);
  const status: Status = shown < target - tolerance ? 'low' : shown > target + tolerance ? 'high' : 'within';
  return { status, targetText: `Target ${displayTenths(target)} ± ${displayTenths(tolerance)} ${u}` };
}

function missingText(spec: MetricSpec, hasFrom: boolean, hasMinus: boolean): string {
  if (!hasFrom && !hasMinus) return spec.needsBoth;
  return hasFrom ? spec.needsMinus : spec.needsFrom;
}

function computeOne(metric: Metric, reading: Reading, targets: Targets, unit: TempUnit): CalcResult {
  const spec = SPECS[metric];
  const from = reading[spec.from];
  const minus = reading[spec.minus];
  if (from === null || minus === null) {
    const needs = missingText(spec, from !== null, minus !== null);
    return {
      metric, label: spec.label, formula: spec.formula, shown: null, status: 'needsInput', word: STATUS_WORD.needsInput,
      working: null, needs, targetText: null, spoken: `${spec.label} not calculated yet. ${needs.replace('— ', '')}.`,
    };
  }
  const a = toDisplayTemp(from, unit);
  const b = toDisplayTemp(minus, unit);
  const shown = a - b;
  const u = UNIT_LABEL[unit];
  const { status, targetText } = classify(metric, shown, targets, unit);
  const working = `${displayTenths(a)} − ${wrapNegative(b)} = ${displayTenths(shown)} ${u}`;
  const spoken = `${spec.label} ${spokenTenths(shown)} ${unit === 'F' ? 'degrees Fahrenheit' : 'degrees Celsius'}, ${STATUS_WORD[status].toLowerCase()}. `
    + `${spec.spoken}. ${spokenTenths(a)} minus ${spokenTenths(b)} equals ${spokenTenths(shown)}.`;
  return { metric, label: spec.label, formula: spec.formula, shown, status, word: STATUS_WORD[status], working, needs: null, targetText, spoken };
}

/** Superheat, subcooling and split for one reading, judged against the given targets. */
export function computeResults(reading: Reading, targets: Targets, unit: TempUnit): readonly CalcResult[] {
  return METRICS.map((metric) => computeOne(metric, reading, targets, unit));
}

export function resultFor(results: readonly CalcResult[], metric: Metric): CalcResult {
  const found = results.find((r) => r.metric === metric);
  if (!found) throw new RangeError('Missing result');
  return found;
}

// ───────────────────────── Equipment summaries ─────────────────────────

export interface EquipmentSummary {
  readonly equipment: Equipment;
  readonly visitCount: number;
  readonly lastVisit: Visit | null;
  readonly superheat: CalcResult | null;
  readonly subcooling: CalcResult | null;
}

export function visitsFor(equipmentId: string, visits: readonly Visit[]): Visit[] {
  return visits.filter((v) => v.equipmentId === equipmentId).sort(compareVisitsNewestFirst);
}

/** One pass over all visits: the newest visit and the visit count per piece of equipment. */
export function summarizeEquipment(equipment: readonly Equipment[], visits: readonly Visit[], unit: TempUnit): EquipmentSummary[] {
  const latest = new Map<string, Visit>();
  const counts = new Map<string, number>();
  for (const v of visits) {
    counts.set(v.equipmentId, (counts.get(v.equipmentId) ?? 0) + 1);
    const current = latest.get(v.equipmentId);
    if (!current || compareVisitsNewestFirst(v, current) < 0) latest.set(v.equipmentId, v);
  }
  return equipment.map((e) => {
    const lastVisit = latest.get(e.id) ?? null;
    const results = lastVisit ? computeResults(lastVisit.reading, lastVisit.targets, unit) : null;
    return {
      equipment: e,
      visitCount: counts.get(e.id) ?? 0,
      lastVisit,
      superheat: results ? resultFor(results, 'superheat') : null,
      subcooling: results ? resultFor(results, 'subcooling') : null,
    };
  });
}

export const NO_SITE_LABEL = 'No site';

export interface SiteGroup {
  readonly site: string;
  readonly items: readonly EquipmentSummary[];
}

/** Groups by customer site (A to Z, units without a site last); units A to Z inside each site. */
export function groupBySite(summaries: readonly EquipmentSummary[]): SiteGroup[] {
  const bySite = new Map<string, EquipmentSummary[]>();
  for (const s of summaries) {
    const key = s.equipment.site;
    bySite.set(key, [...(bySite.get(key) ?? []), s]);
  }
  return [...bySite.entries()]
    .sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
    .map(([site, items]) => ({
      site: site || NO_SITE_LABEL,
      items: [...items].sort((x, y) => x.equipment.name.localeCompare(y.equipment.name)),
    }));
}

/** Case-insensitive match on label, site, make, model and serial. */
export function matchesQuery(equipment: Equipment, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [equipment.name, equipment.site, equipment.make, equipment.model, equipment.serial]
    .some((field) => field.toLowerCase().includes(q));
}
