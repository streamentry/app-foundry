import { daysBetween, seasonOf } from './dates.ts';
import { pickNet } from './lots.ts';
import type { Farm, Pick } from './types.ts';

interface Listed {
  readonly id: string;
  readonly retired: boolean;
}

/**
 * What is still in use, the most recently picked first, the rest in their own order. `keep` is the one a record
 * being corrected already has: it is offered even when it has since been retired.
 */
export function recentFirst<T extends Listed>(
  items: readonly T[],
  picks: readonly Pick[],
  idOf: (p: Pick) => string,
  keep?: string,
): readonly T[] {
  const last = new Map<string, number>();
  for (const p of picks) last.set(idOf(p), Math.max(last.get(idOf(p)) ?? 0, p.at));
  return items
    .filter((i) => !i.retired || i.id === keep)
    .map((item, order) => ({ item, order }))
    .sort((a, b) => (last.get(b.item.id) ?? 0) - (last.get(a.item.id) ?? 0) || a.order - b.order)
    .map((x) => x.item);
}

function latest(picks: readonly Pick[]): Pick | null {
  return picks.reduce<Pick | null>((best, p) => (best === null || p.at > best.at ? p : best), null);
}
/** The bed this crop was last picked from, if that bed is still in use. */
export function lastBedFor(farm: Farm, cropId: string): string | null {
  const pick = latest(farm.picks.filter((p) => p.cropId === cropId));
  return pick && farm.beds.some((b) => b.id === pick.bedId && !b.retired) ? pick.bedId : null;
}
/** The container and count of the last crate, to start the next one from. */
export function lastCrate(farm: Farm): { containerId: string; count: number } | null {
  const pick = latest(farm.picks);
  if (!pick || pick.containerId === null) return null;
  return farm.containers.some((c) => c.id === pick.containerId && !c.retired)
    ? { containerId: pick.containerId, count: pick.count }
    : null;
}

/**
 * What the weigh screen starts from. With crates in the log, the last one decides (loose stays loose). For the
 * very first crate it is the first container in use: someone who set one up means to weigh in it.
 */
export function firstCrate(farm: Farm): { containerId: string; count: number } | null {
  if (farm.picks.length > 0) return lastCrate(farm);
  const first = farm.containers.find((c) => !c.retired);
  return first ? { containerId: first.id, count: 1 } : null;
}

const HABIT_DAYS = 6;
/** The middle gap, in days, between the last few picking days; null until there are three. */
export function usualGap(days: readonly string[]): number | null {
  const distinct = [...new Set(days)].sort().slice(-HABIT_DAYS);
  if (distinct.length < 3) return null;
  const gaps = distinct
    .slice(1)
    .map((d, i) => daysBetween(distinct[i]!, d))
    .sort((a, b) => a - b);
  const mid = Math.floor(gaps.length / 2);
  return gaps.length % 2 === 1 ? gaps[mid]! : Math.round((gaps[mid - 1]! + gaps[mid]!) / 2);
}

export interface Overdue {
  readonly bedId: string;
  /** Days since it was last picked. */
  readonly days: number;
  readonly usual: number;
  /** Net weight of its last picking day. */
  readonly lastG: number;
}
/** After this long the crop is over, not late. */
const SEASON_OVER = 45;

/** Beds well past their own gap on the day given, the longest wait first. */
export function overdueBeds(farm: Farm, today: string): readonly Overdue[] {
  const out: Overdue[] = [];
  for (const bed of farm.beds) {
    if (bed.retired) continue;
    const picks = farm.picks.filter(
      (p) => p.bedId === bed.id && seasonOf(p.day) === seasonOf(today) && p.day <= today,
    );
    const usual = usualGap(picks.map((p) => p.day));
    if (usual === null) continue;
    const last = picks.reduce((d, p) => (p.day > d ? p.day : d), '');
    const days = daysBetween(last, today);
    const late = Math.max(Math.ceil(usual * 1.5), usual + 2);
    if (days <= late || days > Math.min(SEASON_OVER, usual * 6)) continue;
    const lastG = picks.reduce((sum, p) => (p.day === last ? sum + pickNet(p) : sum), 0);
    out.push({ bedId: bed.id, days, usual, lastG });
  }
  return out.sort((a, b) => b.days - a.days);
}
