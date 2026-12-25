import type { Block, Cell } from './block.ts';
import type { CutLine } from './cutlist.ts';

/**
 * Shapes inside a cell, as fractions of its side. `corner` fills the lower left half of its box, `peak` is a triangle
 * standing on the lower edge.
 */
export interface Tile {
  readonly shape: 'rect' | 'corner' | 'peak';
  readonly fabric: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
export interface CellDrawing {
  readonly base: string;
  readonly tiles: readonly Tile[];
}

export function cellTiles(cell: Cell): CellDrawing {
  const first = cell.fabrics[0]!;
  const second = cell.fabrics[1] ?? first;
  const rect = (fabric: string, x: number, y: number, w: number, h: number): Tile => ({
    shape: 'rect',
    fabric,
    x,
    y,
    w,
    h,
  });
  const t = 1 / 3;
  switch (cell.kind) {
    case 'square':
      return { base: first, tiles: [] };
    case 'triangles':
      return { base: second, tiles: [{ shape: 'corner', fabric: first, x: 0, y: 0, w: 1, h: 1 }] };
    case 'four':
      return {
        base: second,
        tiles: [rect(first, 0, 0, 0.5, 0.5), rect(first, 0.5, 0.5, 0.5, 0.5)],
      };
    case 'nine':
      return {
        base: first,
        tiles: [
          rect(second, t, 0, t, t),
          rect(second, 0, t, t, t),
          rect(second, 2 * t, t, t, t),
          rect(second, t, 2 * t, t, t),
        ],
      };
    case 'geese':
      return {
        base: second,
        tiles: [0, 0.5].map((y): Tile => ({ shape: 'peak', fabric: first, x: 0, y, w: 1, h: 0.5 })),
      };
    case 'rails':
      return {
        base: first,
        tiles: cell.fabrics
          .slice(1)
          .map((f, i) => rect(f, 0, (i + 1) / cell.fabrics.length, 1, 1 / cell.fabrics.length)),
      };
  }
}

/** Views needed to draw one block: two for the block, two for each cell, one for a rectangle and two for a triangle. */
export const viewsOf = (block: Block): number =>
  block.cells.reduce(
    (n, c) => n + 2 + cellTiles(c).tiles.reduce((m, t) => m + (t.shape === 'rect' ? 1 : 2), 0),
    2,
  );

export const MOST_VIEWS = 1500;

/** How much of a quilt is drawn: all of it, or the top left corner when drawing everything would be slow. */
export function cornerOf(
  block: Block,
  across: number,
  down: number,
): { readonly across: number; readonly down: number } {
  const most = Math.floor(MOST_VIEWS / viewsOf(block));
  if (across * down <= most) return { across, down };
  const wide = Math.min(
    across,
    Math.max(1, Math.round(across * Math.sqrt(most / (across * down)))),
  );
  const high = Math.min(down, Math.max(1, Math.floor(most / wide)));
  return { across: Math.min(wide, most), down: high };
}

/** A strip across the fabric as fractions of its usable width: the pieces cut from it and what is left over. */
export function stripMarks(
  line: Pick<CutLine, 'each' | 'perStrip' | 'pieces'>,
  usable: number,
): { readonly pieces: readonly number[]; readonly rest: number } {
  if (line.each === null) return { pieces: [1], rest: 0 };
  const count = Math.min(line.perStrip, line.pieces);
  const part = line.each / usable;
  return { pieces: Array.from({ length: count }, () => part), rest: 1 - count * part };
}
