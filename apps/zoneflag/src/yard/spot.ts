/**
 * Places on a picture. A spot is stored in ten-thousandths of the picture, so it means the same on every screen, turned
 * or zoomed. All functions are worklets: the same code runs under the fingers on the UI thread and in the tests.
 */
export const GRID = 10_000;
export const MOST_ZOOM = 6;

export type Spot = { readonly u: number; readonly v: number };
export type Point = { readonly x: number; readonly y: number };
export type Size = { readonly w: number; readonly h: number };
/** Where the whole picture lies in the hole when nothing is zoomed. */
export type Box = Size & { readonly left: number; readonly top: number };
/** What the fingers did: moved by x and y, enlarged k times from the top left corner of the hole. */
export type Frame = Point & { readonly k: number };
/** A view without a photo is an upright sheet of squares. */
export const SKETCH: Size = { w: 1200, h: 1600 };
export const STILL: Frame = { x: 0, y: 0, k: 1 };

export function fitBox(picture: Size, hole: Size): Box {
  'worklet';
  const by = Math.min(hole.w / picture.w, hole.h / picture.h);
  const w = picture.w * by;
  const h = picture.h * by;
  return { left: (hole.w - w) / 2, top: (hole.h - h) / 2, w, h };
}

export function toHole(spot: Spot, box: Box, frame: Frame): Point {
  'worklet';
  return {
    x: frame.x + frame.k * (box.left + (spot.u / GRID) * box.w),
    y: frame.y + frame.k * (box.top + (spot.v / GRID) * box.h),
  };
}

/** The spot under a point, or null beside the picture. */
export function toSpot(point: Point, box: Box, frame: Frame): Spot | null {
  'worklet';
  const u = Math.round((((point.x - frame.x) / frame.k - box.left) / box.w) * GRID);
  const v = Math.round((((point.y - frame.y) / frame.k - box.top) / box.h) * GRID);
  // Written so that a point that is not a number fails as well.
  return u >= 0 && u <= GRID && v >= 0 && v <= GRID ? { u: u + 0, v: v + 0 } : null;
}

function hold(at: number, k: number, start: number, length: number, room: number): number {
  'worklet';
  if (k * length <= room) return room / 2 - k * (start + length / 2);
  return Math.min(-k * start, Math.max(room - k * (start + length), at));
}

/** The nearest frame that keeps the picture over the hole, or centered where it is smaller than the hole. */
export function settle(frame: Frame, box: Box, hole: Size): Frame {
  'worklet';
  if (!(frame.k > 1)) return STILL;
  const k = Math.min(MOST_ZOOM, frame.k);
  return {
    x: hold(frame.x, k, box.left, box.w, hole.w),
    y: hold(frame.y, k, box.top, box.h, hole.h),
    k,
  };
}

/** Enlarges around a point, which stays where it is. */
export function zoomAt(frame: Frame, focal: Point, by: number, box: Box, hole: Size): Frame {
  'worklet';
  const k = Math.min(MOST_ZOOM, Math.max(1, frame.k * by));
  const grown = k / frame.k;
  return settle(
    { x: focal.x - (focal.x - frame.x) * grown, y: focal.y - (focal.y - frame.y) * grown, k },
    box,
    hole,
  );
}

const keep = (n: number): number => {
  'worklet';
  return Math.min(GRID, Math.max(0, Math.round(n)));
};

/** A flag moved by a finger. It stops at the edge of the picture. */
export function carry(spot: Spot, by: Point, box: Box, frame: Frame): Spot {
  'worklet';
  return {
    u: keep(spot.u + (by.x / (frame.k * box.w)) * GRID),
    v: keep(spot.v + (by.y / (frame.k * box.h)) * GRID),
  };
}

/** The index of the spot nearest to a touch, or -1. `lift` is how far above its foot a flag is seen and touched. */
export function nearest(
  spots: readonly Spot[],
  touch: Point,
  box: Box,
  frame: Frame,
  reach: number,
  lift = 0,
): number {
  'worklet';
  let best = -1;
  let least = reach;
  for (let i = 0; i < spots.length; i += 1) {
    const spot = spots[i];
    if (spot === undefined) continue;
    const p = toHole(spot, box, frame);
    const far = Math.hypot(p.x - touch.x, p.y - lift - touch.y);
    if (far <= least) {
      best = i;
      least = far;
    }
  }
  return best;
}

/** A flag stands on a mast, so its cloth is this far above the spot it marks. */
export const FLAG_LIFT = 26;
const CLOTH = 22;
const FOOT = 14;
/** The flag under a finger: on its cloth, or right at its foot where the head is. */
export function flagAt(spots: readonly Spot[], touch: Point, box: Box, frame: Frame): number {
  'worklet';
  const cloth = nearest(spots, touch, box, frame, CLOTH, FLAG_LIFT);
  return cloth >= 0 ? cloth : nearest(spots, touch, box, frame, FOOT);
}
