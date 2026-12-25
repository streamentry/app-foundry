import type { Face } from '../model/types.ts';

/** Short side of a pane at each zoom. The smallest is still a full touch target on both systems. */
export const ZOOMS = [48, 62, 80, 108] as const;
export const GAP = 3;
const TALL = 1.5;
/** Print inside a pane follows the system's text size up to here, and the pane grows with it. */
export const MOST_SCALE = 1.4;

export type PaneSize = { readonly width: number; readonly height: number };
export function paneSize(lay: Face['lay'], zoom: number, fontScale: number): PaneSize {
  const short = Math.round(
    (ZOOMS[zoom] ?? ZOOMS[0]) * Math.min(MOST_SCALE, Math.max(1, fontScale)),
  );
  const long = Math.round(short * TALL);
  return lay === 'portrait' ? { width: short, height: long } : { width: long, height: short };
}

/** The zoom that a pinch ends on: the nearest one to the size under the fingers. */
export function zoomAfter(zoom: number, scale: number): number {
  const wanted = (ZOOMS[zoom] ?? ZOOMS[0]) * scale;
  return ZOOMS.reduce(
    (best, size, i) => (Math.abs(size - wanted) < Math.abs((ZOOMS[best] ?? 0) - wanted) ? i : best),
    0,
  );
}

/** How far to scroll along one side so that a pane stands in the middle, without leaving the board. */
export function scrollFor(index: number, pane: number, count: number, view: number): number {
  const step = pane + GAP;
  const middle = index * step + pane / 2;
  return Math.max(0, Math.min(middle - view / 2, count * step - GAP - view));
}
