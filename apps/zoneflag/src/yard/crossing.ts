import type { Length } from './tape.ts';

/** Positions on the card, 0 to 1 from its top left corner. Only for drawing: the lengths themselves stay whole numbers. */
export type Dot = { readonly x: number; readonly y: number };
export type Crossing =
  | {
      readonly meets: true;
      /** The distance between the two points was measured, so the drawing is to scale. */
      readonly scaled: boolean;
      readonly a: Dot;
      readonly b: Dot;
      readonly spot: Dot;
      readonly ra: number;
      readonly rb: number;
    }
  /** The tapes are too short to reach each other, or one ends inside the reach of the other. */
  | { readonly meets: false; readonly gap: 'short' | 'inside' };

/** Without a measured base the arcs are drawn as if they met at this angle, which is easy to read. */
const SKETCH_ANGLE = (75 * Math.PI) / 180;
const EDGE = 0.12;

/** Where two tapes meet, for the drawing on a card. The part is always drawn above the line between the points. */
export function crossing(first: Length, second: Length, between: Length | null): Crossing {
  if (between !== null && first + second < between) return { meets: false, gap: 'short' };
  if (between !== null && Math.abs(first - second) > between)
    return { meets: false, gap: 'inside' };
  const base =
    between ?? Math.sqrt(first ** 2 + second ** 2 - 2 * first * second * Math.cos(SKETCH_ANGLE));
  const x = (first ** 2 - second ** 2 + base ** 2) / (2 * base);
  const y = Math.sqrt(Math.max(0, first ** 2 - x ** 2));

  const [low, high] = [Math.min(0, x), Math.max(base, x)];
  const scale = (1 - 2 * EDGE) / Math.max(high - low, y);
  const left = (1 - (high - low) * scale) / 2;
  const floor = (1 + y * scale) / 2;
  const dot = (px: number, py: number): Dot => ({
    x: left + (px - low) * scale,
    y: floor - py * scale,
  });
  return {
    meets: true,
    scaled: between !== null,
    a: dot(0, 0),
    b: dot(base, 0),
    spot: dot(x, y),
    ra: first * scale,
    rb: second * scale,
  };
}
