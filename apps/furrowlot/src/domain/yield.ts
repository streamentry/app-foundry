import { seasonOf } from './dates.ts';
import { pickNet } from './lots.ts';
import type { Farm } from './types.ts';

export interface BedYield {
  readonly bedId: string;
  readonly grams: number;
  /** The bed's length in that season: as recorded with its latest crate then, else as it is now. */
  readonly lengthCm: number;
  /** Net weight for each metre of bed this season. */
  readonly gramsPerMetre: number;
  /** Heaviest crop first. */
  readonly byCrop: readonly { readonly cropId: string; readonly grams: number }[];
}

/** One entry for every bed, in the farm's own order. */
export function bedYields(farm: Farm, season: number): readonly BedYield[] {
  return farm.beds.map((bed) => {
    const crops = new Map<string, number>();
    let lengthCm = bed.lengthCm;
    let latest = -1;
    for (const p of farm.picks) {
      if (p.bedId !== bed.id || seasonOf(p.day) !== season) continue;
      crops.set(p.cropId, (crops.get(p.cropId) ?? 0) + pickNet(p));
      if (p.bedCm !== undefined && p.at > latest) {
        latest = p.at;
        lengthCm = p.bedCm;
      }
    }
    const byCrop = [...crops.entries()]
      .map(([cropId, grams]) => ({ cropId, grams }))
      .sort((a, b) => b.grams - a.grams);
    const grams = byCrop.reduce((sum, c) => sum + c.grams, 0);
    return {
      bedId: bed.id,
      grams,
      lengthCm,
      gramsPerMetre: Math.round(grams / (lengthCm / 100)),
      byCrop,
    };
  });
}

/** A bed as drawn from above. */
export interface Strip extends BedYield {
  /** Length against the longest bed drawn, 0 to 1. */
  readonly length: number;
  /** Yield per metre against the best bed drawn, 0 to 1. */
  readonly fill: number;
}

/** The beds to draw for a season: every bed in use, and retired ones that were picked in it. */
export function fieldStrips(farm: Farm, season: number): readonly Strip[] {
  const lengths = new Map(farm.beds.map((b) => [b.id, b]));
  const shown = bedYields(farm, season).filter(
    (y) => !lengths.get(y.bedId)!.retired || y.grams > 0,
  );
  const longest = Math.max(1, ...shown.map((y) => y.lengthCm));
  const best = Math.max(0, ...shown.map((y) => y.gramsPerMetre));
  return shown.map((y) => ({
    ...y,
    length: y.lengthCm / longest,
    fill: best > 0 ? y.gramsPerMetre / best : 0,
  }));
}
