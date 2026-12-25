import { CM, INCH, type Ruler } from './grain.ts';
import type { Part, Piece } from './job.ts';

/**
 * Starting points: sizes such pieces of furniture often have, in inches, entered by us and not taken from a yardage
 * chart. Every piece made from one is marked as typical until somebody has put a tape on it. Backs of wide sofas are given in
 * panels that fit a 54 inch roll.
 */
type Line = readonly [
  name: string,
  part: Part,
  w: number,
  l: number,
  qty: number,
  centre?: boolean,
];
export const PRESETS = {
  dining: [['Seat', 'seat', 22, 22, 1, true]],
  armchair: [
    ['Inside back', 'back', 27, 30, 1, true],
    ['Outside back', 'back', 28, 30, 1],
    ['Seat', 'seat', 26, 30, 1],
    ['Inside arm', 'arm', 26, 24, 2],
    ['Outside arm', 'arm', 26, 18, 2],
    ['Arm front', 'arm', 6, 22, 2],
    ['Front band', 'band', 28, 10, 1],
    ['Cushion face', 'cushion', 24, 24, 2, true],
    ['Cushion boxing', 'cushion', 48, 5, 2],
  ],
  wing: [
    ['Inside back', 'back', 26, 34, 1, true],
    ['Outside back', 'back', 28, 38, 1],
    ['Seat', 'seat', 26, 28, 1],
    ['Inside wing', 'wing', 14, 20, 2],
    ['Outside wing', 'wing', 14, 20, 2],
    ['Inside arm', 'arm', 24, 22, 2],
    ['Outside arm', 'arm', 26, 18, 2],
    ['Front band', 'band', 26, 9, 1],
    ['Cushion face', 'cushion', 22, 24, 2, true],
    ['Cushion boxing', 'cushion', 46, 5, 2],
  ],
  sofa2: [
    ['Inside back panel', 'back', 26, 30, 2, true],
    ['Outside back panel', 'back', 30, 30, 2],
    ['Seat deck panel', 'seat', 26, 28, 2],
    ['Inside arm', 'arm', 28, 24, 2],
    ['Outside arm', 'arm', 30, 20, 2],
    ['Arm front', 'arm', 8, 24, 2],
    ['Front band panel', 'band', 30, 10, 2],
    ['Cushion face', 'cushion', 25, 25, 4, true],
    ['Cushion boxing', 'cushion', 50, 5, 4],
  ],
  sofa3: [
    ['Inside back panel', 'back', 26, 30, 3, true],
    ['Outside back panel', 'back', 28, 30, 3],
    ['Seat deck panel', 'seat', 26, 28, 3],
    ['Inside arm', 'arm', 28, 24, 2],
    ['Outside arm', 'arm', 30, 20, 2],
    ['Arm front', 'arm', 8, 24, 2],
    ['Front band panel', 'band', 28, 10, 3],
    ['Cushion face', 'cushion', 25, 25, 6, true],
    ['Cushion boxing', 'cushion', 50, 5, 6],
  ],
  ottoman: [
    ['Top', 'seat', 24, 20, 1, true],
    ['Long side', 'band', 24, 14, 2],
    ['Short side', 'band', 20, 14, 2],
  ],
  headboard: [
    ['Front, middle', 'back', 30, 32, 1, true],
    ['Front, side', 'back', 18, 32, 2],
    ['Border', 'band', 44, 6, 2],
  ],
  cushion: [
    ['Face', 'cushion', 22, 22, 2, true],
    ['Boxing', 'cushion', 44, 4, 2],
    ['Zipper strip', 'band', 26, 3, 2],
  ],
} as const satisfies Record<string, readonly Line[]>;
export type PresetKey = keyof typeof PRESETS;
export const PRESET_KEYS = Object.keys(PRESETS) as readonly PresetKey[];

export function presetPieces(key: PresetKey, ruler: Ruler, newId: () => string): Piece[] {
  const size = (inches: number): number =>
    ruler === 'inch' ? inches * INCH : Math.round((inches * INCH) / CM) * CM;
  const lines: readonly Line[] = PRESETS[key];
  return lines.map(([name, part, w, l, qty, centre = false]) => ({
    id: newId(),
    name,
    part,
    w: size(w),
    l: size(l),
    qty,
    centre,
    match: false,
    mayTurn: false,
    typical: true,
  }));
}
