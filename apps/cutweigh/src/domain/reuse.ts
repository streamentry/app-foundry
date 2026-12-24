import { shareOut } from './exact.ts';
import { figures, merged } from './figures.ts';
import { said, unsaid, type Said, type Test } from './types.ts';

/** What a new delivery should come to. `test` is made up from expected weights and is never saved. */
export type Expected = { readonly test: Test; readonly loss: number };

/** The same shares of a new weight. Lines and loss together add up to it, to the gram. */
export function reuse(old: Test, weight: number, cost: number): Said<Expected> {
  if (old.status !== 'closed') return unsaid('not-closed');
  if (old.lines.length === 0) return unsaid('nothing-weighed');
  const { left } = figures(old);
  if (left < 0) return unsaid('too-much-out');
  const { lines } = merged(old);
  const parts = shareOut(weight, [...lines.map((l) => BigInt(l.weight)), BigInt(left)]);
  return said({
    test: { ...old, weight, cost, lines: lines.map((l, i) => ({ ...l, weight: parts[i] ?? 0 })) },
    loss: parts.at(-1) ?? 0,
  });
}
