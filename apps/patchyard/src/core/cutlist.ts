import type { Cell } from './block.ts';
import { geeseCuts, squareCut, triangleCut } from './cuts.ts';
import { layOut, type Layout } from './layout.ts';
import { MEASURES, ceilTo } from './measure.ts';
import type { Fabric, Plan } from './plan.ts';
import { joinedStrips, perStrip, stripsFor } from './strips.ts';

export type Use =
  | 'square'
  | 'triangles'
  | 'goose'
  | 'sky'
  | 'four'
  | 'nine'
  | 'rails'
  | 'sash'
  | 'rows'
  | 'border'
  | 'binding';

export interface LongPiece {
  readonly place: 'sides' | 'ends' | 'rows';
  readonly count: number;
  /** Seams included. */
  readonly length: number;
}

/** One thing to do with the rotary cutter: cut `strips` strips this wide, then cut them into pieces. */
export interface CutLine {
  /** Changes whenever the size or a count changes, so a tick never outlives the cut it stood for. */
  readonly key: string;
  readonly uses: readonly Use[];
  readonly strips: number;
  readonly stripWidth: number;
  /** Length of each sub-cut; null when the strips stay long (strip sets, borders, binding). */
  readonly each: number | null;
  readonly perStrip: number;
  /** Long pieces to cut once the strips are joined end to end; empty for every other line. */
  readonly lengths: readonly LongPiece[];
  readonly pieces: number;
  /** What a sewn triangle unit must measure, seams included. */
  readonly trimTo: number | null;
}

export interface FabricCuts {
  readonly fabric: Fabric;
  readonly lines: readonly CutLine[];
  readonly pieces: number;
  /** Strips laid end to end down the length of the cloth. */
  readonly length: number;
  readonly buy: number;
}

/** Strips sewn side by side and then cut across into segments. */
export interface StripSet {
  readonly kind: 'four' | 'nine' | 'rails';
  readonly fabrics: readonly string[];
  readonly stripWidth: number;
  readonly sets: number;
  readonly segments: number;
  readonly segment: number;
}

export interface Backing {
  readonly width: number;
  readonly height: number;
  readonly panels: number;
  readonly panelLength: number;
  readonly buy: number;
}
export interface CutPlan {
  readonly grid: Layout;
  readonly fabrics: readonly FabricCuts[];
  readonly sets: readonly StripSet[];
  readonly backing: Backing;
}

/** Equal squares of one fabric are cut together, whatever unit they end up in. */
interface Squares {
  readonly fabric: string;
  readonly size: number;
  readonly pieces: number;
  readonly use: Use;
  readonly trimTo: number | null;
}
type LongStrips = Omit<CutLine, 'key' | 'uses' | 'each' | 'perStrip' | 'trimTo'> & {
  readonly fabric: string;
  readonly use: Use;
};

/** Cells that are made the same way, with how many the whole quilt has. The turn does not matter for cutting. */
function countCells(
  plan: Plan,
  blocks: number,
): readonly { readonly cell: Cell; readonly count: number }[] {
  const groups = new Map<string, { cell: Cell; count: number }>();
  for (const cell of plan.block.cells) {
    // Two triangles are the same unit whichever half is named first.
    const fabrics = cell.kind === 'triangles' ? [...cell.fabrics].sort() : cell.fabrics;
    const key = `${cell.kind}:${fabrics.join()}`;
    groups.set(key, { cell: { ...cell, fabrics }, count: (groups.get(key)?.count ?? 0) + blocks });
  }
  return [...groups.values()];
}

function squaresFor(plan: Plan, cell: Cell, count: number): readonly Squares[] {
  const { seamPair: pair, system, oversize } = plan;
  const side = plan.block.size / plan.block.per;
  const [first, second] = cell.fabrics;
  if (cell.kind === 'square')
    return [
      { fabric: first!, size: squareCut(side, pair), pieces: count, use: 'square', trimTo: null },
    ];
  if (cell.kind === 'triangles') {
    const size = triangleCut(side, pair, system, oversize);
    return [first!, second!].map((fabric) => ({
      fabric,
      size,
      pieces: Math.ceil(count / 2),
      use: 'triangles' as const,
      trimTo: side + pair,
    }));
  }
  if (cell.kind === 'geese') {
    // A cell holds two geese, each as wide as the cell and half as high. Four come from one large square.
    const { large, small } = geeseCuts(side, side / 2, pair, system, oversize);
    const rounds = Math.ceil((2 * count) / 4);
    return [
      { fabric: first!, size: large, pieces: rounds, use: 'goose', trimTo: null },
      { fabric: second!, size: small, pieces: 4 * rounds, use: 'sky', trimTo: null },
    ];
  }
  return [];
}

function setsFor(plan: Plan, cell: Cell, count: number): readonly StripSet[] {
  const { seamPair: pair, usable } = plan;
  const side = plan.block.size / plan.block.per;
  const [a, b] = cell.fabrics;
  const make = (
    kind: StripSet['kind'],
    fabrics: readonly string[],
    patch: number,
    segments: number,
    segment: number,
  ): StripSet => ({
    kind,
    fabrics,
    stripWidth: patch + pair,
    sets: stripsFor(segments, segment, usable),
    segments,
    segment,
  });
  if (cell.kind === 'four') return [make('four', [a!, b!], side / 2, 2 * count, side / 2 + pair)];
  if (cell.kind === 'nine') {
    const patch = side / 3;
    return [
      make('nine', [a!, b!, a!], patch, 2 * count, patch + pair),
      make('nine', [b!, a!, b!], patch, count, patch + pair),
    ];
  }
  return cell.kind === 'rails'
    ? [make('rails', cell.fabrics, side / cell.fabrics.length, count, side + pair)]
    : [];
}

/** Sashing between rows, borders and binding: long pieces joined from strips. */
function edgesFor(plan: Plan, g: Layout): readonly LongStrips[] {
  const { seamPair: pair, usable, sash, border, binding } = plan;
  const out: LongStrips[] = [];
  const add = (
    use: Use,
    fabric: string,
    stripWidth: number,
    total: number,
    loss: number,
    pieces: number,
    lengths: readonly LongPiece[],
  ): void => {
    const strips = joinedStrips(total, usable, loss);
    out.push({ use, fabric, stripWidth, pieces, lengths, strips });
  };
  if (border.width > 0) {
    // Sides first, then top and bottom across the full width.
    add(
      'border',
      border.fabric,
      border.width + pair,
      2 * (g.innerHeight + pair) + 2 * (g.width + pair),
      pair,
      4,
      [
        { place: 'sides', count: 2, length: g.innerHeight + pair },
        { place: 'ends', count: 2, length: g.width + pair },
      ],
    );
  }
  if (sash.width > 0 && g.down > 1)
    add(
      'rows',
      sash.fabric,
      sash.width + pair,
      (g.down - 1) * (g.innerWidth + pair),
      pair,
      g.down - 1,
      [{ place: 'rows', count: g.down - 1, length: g.innerWidth + pair }],
    );
  if (binding.width > 0) {
    // A diagonal join uses up the width of the strip.
    add(
      'binding',
      binding.fabric,
      binding.width,
      2 * (g.width + g.height) + MEASURES[plan.system].bindingExtra,
      binding.width,
      1,
      [],
    );
  }
  return out;
}

/** Starts with the fabric's id, which `prepareSave` relies on. */
const keyOf = (fabric: string, l: Omit<CutLine, 'key' | 'perStrip' | 'trimTo'>): string => {
  const long = l.lengths.map((p) => `${p.count}x${p.length}`).join('+') || 'long';
  return `${fabric}:${l.uses.join('+')}:${l.strips}x${l.stripWidth}:${l.each ?? long}:${l.pieces}`;
};

function squareLines(plan: Plan, fabric: string, squares: readonly Squares[]): readonly CutLine[] {
  const sizes = [...new Set(squares.filter((s) => s.fabric === fabric).map((s) => s.size))];
  return sizes.map((size) => {
    const same = squares.filter((s) => s.fabric === fabric && s.size === size);
    const pieces = same.reduce((n, s) => n + s.pieces, 0);
    const line = {
      uses: [...new Set(same.map((s) => s.use))],
      strips: stripsFor(pieces, size, plan.usable),
      stripWidth: size,
      each: size,
      lengths: [],
      pieces,
    };
    return {
      ...line,
      key: keyOf(fabric, line),
      perStrip: perStrip(plan.usable, size),
      trimTo: same.find((s) => s.trimTo !== null)?.trimTo ?? null,
    };
  });
}

function longLines(fabric: string, strips: readonly LongStrips[]): readonly CutLine[] {
  const mine = strips.filter((s) => s.fabric === fabric);
  const groups = [...new Set(mine.map((s) => `${s.use}:${s.stripWidth}`))];
  return groups.map((group) => {
    const same = mine.filter((s) => `${s.use}:${s.stripWidth}` === group);
    const sum = (of: (s: LongStrips) => number): number => same.reduce((n, s) => n + of(s), 0);
    const line = {
      uses: [same[0]!.use],
      strips: sum((s) => s.strips),
      stripWidth: same[0]!.stripWidth,
      each: null,
      lengths: same.flatMap((s) => s.lengths),
      pieces: sum((s) => s.pieces),
    };
    return { ...line, key: keyOf(fabric, line), perStrip: 1, trimTo: null };
  });
}

/** Strips of one strip set, position by position, with the patches they become. */
const stripsOfSet = (s: StripSet): readonly LongStrips[] =>
  s.fabrics.map((fabric) => ({
    use: s.kind,
    fabric,
    stripWidth: s.stripWidth,
    strips: s.sets,
    lengths: [],
    pieces: s.segments,
  }));

function sashPieces(plan: Plan, fabric: string, g: Layout): readonly CutLine[] {
  const { sash, seamPair: pair, usable } = plan;
  const pieces = (g.across - 1) * g.down;
  if (sash.width === 0 || sash.fabric !== fabric || pieces === 0) return [];
  const each = plan.block.size + pair;
  const line = {
    uses: ['sash' as const],
    strips: stripsFor(pieces, each, usable),
    stripWidth: sash.width + pair,
    each,
    lengths: [],
    pieces,
  };
  return [{ ...line, key: keyOf(fabric, line), perStrip: perStrip(usable, each), trimTo: null }];
}

function backingFor(plan: Plan, g: Layout): Backing {
  const { overhang, backingJoin, shopStep } = MEASURES[plan.system];
  const width = g.width + 2 * overhang;
  const height = g.height + 2 * overhang;
  const lengthwise = { panels: joinedStrips(width, plan.usable, backingJoin), panelLength: height };
  const crosswise = { panels: joinedStrips(height, plan.usable, backingJoin), panelLength: width };
  const cloth = (o: typeof lengthwise): number => o.panels * o.panelLength;
  const best = cloth(crosswise) < cloth(lengthwise) ? crosswise : lengthwise;
  return { width, height, ...best, buy: ceilTo(cloth(best), shopStep) };
}

/** The whole answer for a plan. Call `problemOf` first: a plan with a problem has no answer. */
export function workOut(plan: Plan): CutPlan {
  const grid = layOut(plan.size, plan.block.size, plan.sash.width, plan.border.width);
  const cells = countCells(plan, grid.across * grid.down);
  const squares = cells.flatMap(({ cell, count }) => squaresFor(plan, cell, count));
  const sets = cells.flatMap(({ cell, count }) => setsFor(plan, cell, count));
  const long = [...sets.flatMap(stripsOfSet), ...edgesFor(plan, grid)];
  const fabrics = plan.fabrics.flatMap((fabric): FabricCuts[] => {
    const lines = [
      ...squareLines(plan, fabric.id, squares),
      ...sashPieces(plan, fabric.id, grid),
      ...longLines(fabric.id, long),
    ].sort((x, y) => y.stripWidth - x.stripWidth);
    if (lines.length === 0) return [];
    const length = lines.reduce((n, l) => n + l.strips * l.stripWidth, 0);
    const buy = ceilTo(
      length + Math.ceil((length * plan.spare) / 100),
      MEASURES[plan.system].shopStep,
    );
    return [{ fabric, lines, length, buy, pieces: lines.reduce((n, l) => n + l.pieces, 0) }];
  });
  return { grid, fabrics, sets, backing: backingFor(plan, grid) };
}
