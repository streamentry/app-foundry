import { MEASURES, type System } from './measure.ts';

export type UnitKind = 'square' | 'triangles' | 'four' | 'nine' | 'geese' | 'rails';
export type Turn = 0 | 1 | 2 | 3;

/** One cell of a block: a unit, the fabrics it uses in order, and quarter turns clockwise. */
export interface Cell {
  readonly kind: UnitKind;
  readonly fabrics: readonly string[];
  readonly turn: Turn;
}
/** A square block of `per` by `per` equal cells, listed row by row. */
export interface Block {
  readonly size: number;
  readonly per: number;
  readonly cells: readonly Cell[];
}

export interface UnitInfo {
  readonly name: string;
  readonly min: number;
  readonly max: number;
  /** What each fabric does, by position. */
  readonly roles: readonly string[];
  /** Turning it changes how it looks. */
  readonly turns: boolean;
}

export const UNITS: Readonly<Record<UnitKind, UnitInfo>> = {
  square: { name: 'Square', min: 1, max: 1, roles: ['Fabric'], turns: false },
  triangles: {
    name: 'Two triangles',
    min: 2,
    max: 2,
    roles: ['First half', 'Second half'],
    turns: true,
  },
  four: { name: 'Four-patch', min: 2, max: 2, roles: ['Corner', 'Other'], turns: true },
  nine: { name: 'Nine-patch', min: 2, max: 2, roles: ['Corners', 'Sides'], turns: false },
  geese: { name: 'Flying geese', min: 2, max: 2, roles: ['Goose', 'Sky'], turns: true },
  rails: {
    name: 'Rails',
    min: 2,
    max: 4,
    roles: ['Rail 1', 'Rail 2', 'Rail 3', 'Rail 4'],
    turns: true,
  },
};
export const UNIT_KINDS = Object.keys(UNITS) as readonly UnitKind[];
export const MAX_PER = 4;

/** How many equal parts the side of a cell is split into. */
export function partsOf(cell: Cell): number {
  if (cell.kind === 'nine') return 3;
  if (cell.kind === 'four' || cell.kind === 'geese') return 2;
  return cell.kind === 'rails' ? cell.fabrics.length : 1;
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;

/** Block sizes that are a multiple of this split into pieces a ruler can show. */
const evenStep = (block: Block, system: System): number =>
  block.cells.reduce((step, c) => lcm(step, block.per * partsOf(c) * MEASURES[system].cutStep), 1);

export const splitsEvenly = (block: Block, system: System): boolean =>
  block.size % evenStep(block, system) === 0;

/** The nearest block sizes, at most one on each side, that split evenly and that the stepper can reach. */
export function evenSizes(block: Block, system: System): readonly number[] {
  const { min, max, step } = MEASURES[system].block;
  const unit = lcm(step, evenStep(block, system));
  const below = Math.floor(block.size / unit) * unit;
  return [...new Set([below, below === block.size ? below : below + unit])].filter(
    (s) => s >= min && s <= max,
  );
}
