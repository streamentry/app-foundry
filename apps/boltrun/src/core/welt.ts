import { INCH } from './grain.ts';
import type { Spot } from './layout.ts';

/**
 * Welt (piping) strips. They come out of the cloth that lies free beside the pieces first; what is still missing is cut
 * from extra length after the last piece. Every strip gives up its own width where it is joined to the next one.
 */
export type Welt = { readonly length: number; readonly strip: number; readonly bias: boolean };
export type Patch = {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly bias: boolean;
  /** Straight strips only: they run from edge to edge instead of along the roll. */
  readonly across: boolean;
  /** Length of each strip in it. */
  readonly strips: readonly number[];
};
export type WeltCut = {
  readonly patches: readonly Patch[];
  readonly extra: number;
  readonly joined: number;
};

/** Nobody wants a join every hand's breadth. */
export const SHORTEST_STRIP = 12 * INCH;
const MOST_PATCHES = 80;

const worth = (strips: readonly number[], strip: number): number =>
  strips.reduce((sum, length) => sum + length - strip, 0);

/** Straight strips from a rectangle, along whichever side gives more. */
export function straightStrips(
  w: number,
  h: number,
  strip: number,
): { across: boolean; strips: number[] } {
  const lengthwise = h >= SHORTEST_STRIP ? new Array<number>(Math.floor(w / strip)).fill(h) : [];
  const crosswise = w >= SHORTEST_STRIP ? new Array<number>(Math.floor(h / strip)).fill(w) : [];
  const across = worth(crosswise, strip) > worth(lengthwise, strip);
  return { across, strips: across ? crosswise : lengthwise };
}

/**
 * Strips at 45 degrees from a rectangle. Neighbouring cutting lines lie strip × √2 apart along the edge; a strip is as
 * long as the shorter of its two sides, so the corners are lost. Both roundings go against us.
 */
export function biasStrips(w: number, h: number, strip: number): number[] {
  const apart = Math.ceil(strip * 1.41422);
  const side = (c: number): number =>
    Math.floor(Math.max(0, Math.min(c, w) - Math.max(0, c - h)) * 1.41421);
  const strips: number[] = [];
  for (let c = 0; c + apart <= w + h; c += apart) {
    const length = Math.min(side(c), side(c + apart));
    if (length >= SHORTEST_STRIP) strips.push(length);
  }
  return strips;
}

type Box = { readonly x: number; readonly y: number; readonly w: number; readonly h: number };

/** Every widest free rectangle between two edges that something has already cut. */
function* freeBoxes(
  width: number,
  length: number,
  taken: readonly Box[],
  least: number,
): Generator<Box> {
  const lefts = [...new Set([0, ...taken.map((t) => t.x + t.w)])];
  const rights = [...new Set([width, ...taken.map((t) => t.x)])];
  const sorted = [...taken].sort((a, b) => a.y - b.y);
  for (const x of lefts)
    for (const right of rights) {
      if (right - x < least) continue;
      let y = 0;
      for (const t of [...sorted, { x, y: length, w: width, h: 0 }]) {
        if (t.x >= right || t.x + t.w <= x) continue;
        if (t.y - y >= least) yield { x, y, w: right - x, h: t.y - y };
        y = Math.max(y, t.y + t.h);
      }
    }
}

/** The strips of a box, and no more of them than are still needed. */
function patchFrom(box: Box, welt: Welt, need: number): Patch {
  const { strip, bias } = welt;
  if (bias) {
    const enough = (h: number): boolean => worth(biasStrips(box.w, h, strip), strip) >= need;
    const h = enough(box.h) ? leastLength(enough, box.h) : box.h;
    return { ...box, h, bias, across: false, strips: biasStrips(box.w, h, strip) };
  }
  const { across, strips } = straightStrips(box.w, box.h, strip);
  const each = (strips[0] ?? 0) - strip;
  const used = strips.slice(0, each > 0 ? Math.ceil(need / each) : 0);
  const side = used.length * strip;
  return { ...box, ...(across ? { h: side } : { w: side }), bias, across, strips: used };
}

/** The shortest length that is enough. More length never gives fewer strips, so halving finds it. */
function leastLength(enough: (h: number) => boolean, from: number): number {
  let [low, high] = [0, from];
  while (!enough(high)) high *= 2;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (enough(middle)) high = middle;
    else low = middle;
  }
  return high;
}

export function cutWelt(
  width: number,
  spots: readonly Spot[],
  length: number,
  welt: Welt,
): WeltCut {
  const { strip, bias } = welt;
  const patches: Patch[] = [];
  let need = welt.length;
  const take = (patch: Patch): void => {
    patches.push(patch);
    need -= worth(patch.strips, strip);
  };
  while (need > 0 && patches.length < MOST_PATCHES) {
    let best: Patch | null = null;
    let gain = 0;
    for (const box of freeBoxes(width, length, [...spots, ...patches], strip)) {
      const patch = patchFrom(box, welt, need);
      const got = worth(patch.strips, strip);
      if (got > gain) [best, gain] = [patch, got];
    }
    if (!best) break;
    take(best);
  }
  let extra = 0;
  if (need > 0) {
    if (bias) {
      const enough = (h: number): boolean => worth(biasStrips(width, h, strip), strip) >= need;
      extra = leastLength(enough, width);
      take({
        x: 0,
        y: length,
        w: width,
        h: extra,
        bias,
        across: false,
        strips: biasStrips(width, extra, strip),
      });
    } else {
      const count = Math.ceil(need / (width - strip));
      extra = count * strip;
      take({
        x: 0,
        y: length,
        w: width,
        h: extra,
        bias,
        across: true,
        strips: new Array<number>(count).fill(width),
      });
    }
  }
  return { patches, extra, joined: welt.length - need };
}
