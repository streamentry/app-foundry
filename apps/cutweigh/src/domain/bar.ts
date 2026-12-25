import type { LineKind, Test } from './types.ts';

/** The block bar as parts of its width, from 0 to 1. For drawing only; no sum is made from these. */
export type Bar = {
  readonly parts: readonly {
    readonly id: string;
    readonly kind: LineKind;
    readonly size: number;
  }[];
  /** Still on the block: the empty end. */
  readonly rest: number;
  /** Where the weight that came in ends, when more was weighed out. Null otherwise. */
  readonly post: number | null;
};

export function barOf({ weight, lines }: Test): Bar {
  const out = lines.reduce((sum, l) => sum + l.weight, 0);
  const whole = Math.max(weight, out);
  return {
    parts: lines.map(({ id, kind, weight: size }) => ({ id, kind, size: size / whole })),
    rest: (whole - out) / whole,
    post: out > weight ? weight / whole : null,
  };
}
