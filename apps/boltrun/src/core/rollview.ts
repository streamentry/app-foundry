import type { Cloth } from './layout.ts';

/** Moving and zooming the drawn roll. These run on the UI thread, inside gestures. */
export const MOST_ZOOM = 5;

/** `at` is where the drawing starts, `size` how long it is now, `room` how long the window is. */
export function clamp(at: number, size: number, room: number): number {
  'worklet';
  return Math.min(0, Math.max(at, Math.min(0, room - size)));
}
/** Where the drawing has to start so that what lies at `focus` stays there while the zoom goes `from` one `to` another. */
export function zoomAbout(at: number, focus: number, from: number, to: number): number {
  'worklet';
  return focus - ((focus - at) * to) / from;
}
export function settleAt(zoom: number): number {
  'worklet';
  return Math.min(MOST_ZOOM, Math.max(1, zoom));
}

const MOST_LINES = 400;
const MOST_MOTIFS = 300;
const mod = (a: number, m: number): number => ((a % m) + m) % m;

type Column = {
  readonly x: number;
  readonly right: number;
  readonly motif: number;
  readonly fall: number;
};
function columnsOf(cloth: Cloth): Column[] {
  const { width, repeatH: H, repeatV: V } = cloth;
  if (H === 0) return [];
  const motif = cloth.motifX ?? width / 2;
  const first = Math.floor((0 - motif + H / 2) / H);
  const columns: Column[] = [];
  for (let c = first; motif - H / 2 + c * H < width; c += 1) {
    const left = motif - H / 2 + c * H;
    const fall = cloth.halfDrop && mod(c, 2) === 1 ? V / 2 : 0;
    columns.push({
      x: Math.max(0, left),
      right: Math.min(width, left + H),
      motif: motif + c * H,
      fall,
    });
  }
  return columns;
}

export type Dash = { readonly x: number; readonly w: number; readonly y: number };
/** Repeat lines down to `end`; in steps from column to column on a half drop. Null: too many to draw. */
export function linesOf(cloth: Cloth, end: number): Dash[] | null {
  const { repeatV: V, width } = cloth;
  if (V === 0) return [];
  const columns = cloth.halfDrop
    ? columnsOf(cloth).map((c) => ({ x: c.x, w: c.right - c.x, fall: c.fall }))
    : [{ x: 0, w: width, fall: 0 }];
  if ((end / V + 1) * columns.length > MOST_LINES) return null;
  return columns.flatMap(({ x, w, fall }) => {
    const dashes: Dash[] = [];
    for (let y = fall; y <= end; y += V) dashes.push({ x, w, y });
    return dashes;
  });
}

export type Point = { readonly x: number; readonly y: number };
/** The middle of every motif down to `end`. Null: too many to draw. */
export function motifsOf(cloth: Cloth, end: number): Point[] | null {
  const { repeatV: V, width } = cloth;
  const columns = columnsOf(cloth).filter((c) => c.motif >= 0 && c.motif <= width);
  if (V === 0 || columns.length === 0) return [];
  if ((end / V + 1) * columns.length > MOST_MOTIFS) return null;
  return columns.flatMap(({ motif, fall }) => {
    const points: Point[] = [];
    for (let y = mod(V / 2 + fall, V); y <= end; y += V) points.push({ x: motif, y });
    return points;
  });
}
