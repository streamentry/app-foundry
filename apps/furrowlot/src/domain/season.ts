import { seasonOf } from './dates.ts';
import { pickNet } from './lots.ts';
import type { Farm, OutletKind } from './types.ts';

export interface SeasonTotals {
  readonly harvestedG: number;
  /** Heaviest first. */
  readonly byCrop: readonly { readonly cropId: string; readonly grams: number }[];
  readonly byKind: Readonly<Record<OutletKind, number>>;
  readonly sentG: number;
  readonly unsentG: number;
  /** Culled weight as a share of everything harvested, 0 to 1. */
  readonly culledShare: number;
  /** Days with at least one crate weighed. */
  readonly days: number;
}

/** Totals for lots harvested in the season, wherever and whenever they were sent. */
export function seasonTotals(farm: Farm, season: number): SeasonTotals {
  const crops = new Map<string, number>();
  const days = new Set<string>();
  for (const p of farm.picks) {
    if (seasonOf(p.day) !== season) continue;
    crops.set(p.cropId, (crops.get(p.cropId) ?? 0) + pickNet(p));
    days.add(p.day);
  }
  const kinds = new Map(farm.outlets.map((o) => [o.id, o.kind]));
  const byKind: Record<OutletKind, number> = {
    market: 0,
    box: 0,
    restaurant: 0,
    donated: 0,
    culled: 0,
  };
  for (const d of farm.dispatches) {
    const kind = d.kind ?? kinds.get(d.outletId);
    if (kind && seasonOf(d.day) === season) byKind[kind] += d.grams;
  }
  const byCrop = [...crops.entries()]
    .map(([cropId, grams]) => ({ cropId, grams }))
    .sort((a, b) => b.grams - a.grams);
  const harvestedG = byCrop.reduce((sum, c) => sum + c.grams, 0);
  const sentG = Object.values(byKind).reduce((sum, g) => sum + g, 0);
  return {
    harvestedG,
    byCrop,
    byKind,
    sentG,
    unsentG: harvestedG - sentG,
    culledShare: harvestedG > 0 ? byKind.culled / harvestedG : 0,
    days: days.size,
  };
}

/** Seasons with records, newest first; the current one is always there. */
export function seasonsOf(farm: Farm, current: number): readonly number[] {
  return [...new Set([current, ...farm.picks.map((p) => seasonOf(p.day))])].sort((a, b) => b - a);
}
