/** Entered (non-given) cells whose digit repeats a digit in the same row, column or box. Rule feedback only: it never uses the solution. */
import { PEERS } from './domain.ts';

export function repeatCells(givens: readonly number[], values: readonly number[]): Set<number> {
  const out = new Set<number>();
  values.forEach((v, i) => {
    if (givens[i] !== 0 || v === 0) return;
    if (PEERS[i]!.some((p) => values[p] === v)) out.add(i);
  });
  return out;
}
