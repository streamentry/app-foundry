import { monthDay, seasonOf } from './dates.ts';
import type { Dispatch, Farm, Pick } from './types.ts';
import { netGrams } from './weight.ts';

/** Everything of one crop harvested on one day. */
export interface Lot {
  /** Unique in the records, across years. */
  readonly key: string;
  readonly cropId: string;
  readonly day: string;
  readonly picks: readonly Pick[];
  readonly dispatches: readonly Dispatch[];
  /** Beds it came from, in the order first picked. */
  readonly bedIds: readonly string[];
  readonly netG: number;
  readonly sentG: number;
  readonly leftG: number;
}

export const lotKey = (cropId: string, day: string): string => `${day}|${cropId}`;
export function parseLotKey(key: string): { cropId: string; day: string } | null {
  const cut = key.indexOf('|');
  return cut === 10 ? { day: key.slice(0, cut), cropId: key.slice(cut + 1) } : null;
}

/** What goes on the crate: crop code, month and day. */
export const lotCode = (code: string, day: string): string => `${code}-${monthDay(day)}`;
/** The code as shown on screen: the year is added once it is no longer this year's. */
export const lotLabel = (code: string, day: string, today: string): string =>
  seasonOf(day) === seasonOf(today)
    ? lotCode(code, day)
    : `${lotCode(code, day)} (${seasonOf(day)})`;
/** The code in exported files, where it must stand on its own. */
export const lotFileCode = (code: string, day: string): string =>
  `${lotCode(code, day)}-${seasonOf(day)}`;

export const pickNet = (p: Pick): number => netGrams(p.grossG, p.tareG, p.count);

function build(
  cropId: string,
  day: string,
  picks: readonly Pick[],
  dispatches: readonly Dispatch[],
): Lot {
  const netG = picks.reduce((sum, p) => sum + pickNet(p), 0);
  const sentG = dispatches.reduce((sum, d) => sum + d.grams, 0);
  const bedIds = [...new Set([...picks].sort((a, b) => a.at - b.at).map((p) => p.bedId))];
  return {
    key: lotKey(cropId, day),
    cropId,
    day,
    picks,
    dispatches,
    bedIds,
    netG,
    sentG,
    leftG: netG - sentG,
  };
}

/** Every lot, newest day first, then by crop name. */
export function lotsOf(farm: Farm): readonly Lot[] {
  const picks = new Map<string, Pick[]>();
  for (const p of farm.picks) {
    const key = lotKey(p.cropId, p.day);
    picks.set(key, [...(picks.get(key) ?? []), p]);
  }
  const sent = new Map<string, Dispatch[]>();
  for (const d of farm.dispatches) {
    const key = lotKey(d.cropId, d.day);
    sent.set(key, [...(sent.get(key) ?? []), d]);
  }
  const name = new Map(farm.crops.map((c) => [c.id, c.name.toLowerCase()]));
  return [...picks.entries()]
    .map(([key, list]) => build(list[0]!.cropId, list[0]!.day, list, sent.get(key) ?? []))
    .sort(
      (a, b) =>
        b.day.localeCompare(a.day) ||
        (name.get(a.cropId) ?? '').localeCompare(name.get(b.cropId) ?? ''),
    );
}

export function lotOf(farm: Farm, cropId: string, day: string): Lot | null {
  const picks = farm.picks.filter((p) => p.cropId === cropId && p.day === day);
  if (picks.length === 0) return null;
  return build(
    cropId,
    day,
    picks,
    farm.dispatches.filter((d) => d.cropId === cropId && d.day === day),
  );
}

/** Lots with weight that has not gone anywhere, oldest first. */
export const unsentLots = (farm: Farm): readonly Lot[] =>
  lotsOf(farm)
    .filter((l) => l.leftG > 0)
    .reverse();
