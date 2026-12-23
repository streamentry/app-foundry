/** The widest a column of content gets, and the margin beside it on a phone. */
export const COLUMN = 720;
export const MARGIN = 20;

/**
 * Margin on both sides. `inset` is the most a camera cutout or a navigation bar covers at either side when the phone is
 * sideways. Both sides get it: React Native swaps left and right in right-to-left layouts, and the content stays centred.
 */
export function sideMargin(inset: number): number {
  return Math.max(MARGIN, inset + 8);
}

/** Side padding that centres the column in a full-width list that draws its own scroll view. */
export function columnPadding(width: number, inset: number): number {
  return Math.max(sideMargin(inset), (width - COLUMN) / 2);
}

/** A phone on its side: too short for the reading above the keys, wide enough for them to stand next to each other. */
export function isSideways(width: number, height: number): boolean {
  return height < 500 && width >= 560;
}

/** `usable` is the height between the system bars. Below this, a recheck note would push the last keys off the screen. */
export function isShort(usable: number): boolean {
  return usable < 730;
}

/** The smallest phones still in use, such as 360 x 640. */
export function isTiny(usable: number): boolean {
  return usable < 610;
}

/** Font size of the number being typed: as large as fits above a full keypad. */
export function readoutSize(usable: number, largeText: boolean): number {
  if (isTiny(usable)) return 40;
  return largeText || isShort(usable) ? 52 : 68;
}
