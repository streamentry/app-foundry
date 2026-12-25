/** How far text follows the phone's text size. Small text may grow most; a title stops before it fills the screen. */
const TALLEST_BODY = 40;
const TALLEST_TITLE = 56;
export const textLimit = (size: number): number =>
  (size <= 20 ? TALLEST_BODY : TALLEST_TITLE) / size;

/** From here on, things that sit side by side are stacked. */
export const stacks = (fontScale: number): boolean => fontScale >= 1.5;
