/**
 * The geometry of the timeline. The functions marked as worklets run on the UI thread while a finger is down, so they use
 * numbers only and nothing from outside.
 */
const LOWEST = 72;
const PER_MINUTE = 9;
const HIGHEST = 220;

/** Height of an act at normal text size: the longer, the taller, until it would push everything else away. */
export const blockHeight = (seconds: number): number =>
  Math.min(HIGHEST, LOWEST + Math.max(0, seconds / 60 - 1) * PER_MINUTE);
export const isCapped = (seconds: number): boolean => blockHeight(seconds) === HIGHEST;

/** Where a block that was moved by `dy` belongs: its leading edge has to pass the middle of a neighbour. */
export function dropIndex(heights: readonly number[], from: number, dy: number): number {
  'worklet';
  let at = from;
  let way = 0;
  if (dy > 0) {
    for (let i = from + 1; i < heights.length; i += 1) {
      const height = heights[i] ?? 0;
      if (dy <= way + height / 2) break;
      way += height;
      at = i;
    }
  } else {
    for (let i = from - 1; i >= 0; i -= 1) {
      const height = heights[i] ?? 0;
      if (-dy <= way + height / 2) break;
      way += height;
      at = i;
    }
  }
  return at;
}

/** How far block `index` steps aside while the block from `from` hovers over `to`. */
export function shiftFor(index: number, from: number, to: number, height: number): number {
  'worklet';
  if (from < to && index > from && index <= to) return -height;
  if (from > to && index < from && index >= to) return height;
  return 0;
}
