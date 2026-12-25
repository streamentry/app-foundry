import { inside, spotAt } from './board.ts';
import type { Face, Place, Way } from './types.ts';

export const FIRST_WAY: Way = Object.freeze({ pattern: 'rows', right: true, down: true });

const line = (from: number, size: number, up: boolean): number[] => {
  const all = Array.from({ length: size }, (_, i) => (up ? i : size - 1 - i));
  return all.slice(all.indexOf(from));
};

/**
 * The modules of a face in walking order, from a starting place. Places without a module are walked around. Going back
 * and forth turns after each line that has a module in it: somebody on a roof does not turn for an empty line.
 */
export function walkFrom(face: Face, from: Place, { pattern, right, down }: Way): Place[] {
  if (!inside(face, from)) return [];
  const met: Place[] = [];
  const inColumns = pattern === 'columns';
  const [lines, across] = inColumns ? [face.cols, face.rows] : [face.rows, face.cols];
  const [startLine, startAcross] = inColumns ? [from.col, from.row] : [from.row, from.col];
  const lineUp = inColumns ? right : down;
  let up = inColumns ? down : right;
  for (const l of line(startLine, lines, lineUp)) {
    const begin = l === startLine ? startAcross : up ? 0 : across - 1;
    const here = line(begin, across, up)
      .map((a) => (inColumns ? { row: a, col: l } : { row: l, col: a }))
      .filter((p) => spotAt(face, p)?.off === false);
    met.push(...here);
    if (pattern === 'snake' && here.length > 0) up = !up;
  }
  return met;
}
