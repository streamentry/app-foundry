/**
 * How far text and icons follow the phone's text size. Ordinary text at least doubles. Printed figures and codes
 * stop earlier, so the day's count cannot push the walk off the screen.
 */
const TALLEST_TEXT = 40;
const TALLEST_FIGURE = 76;

/** The limit for ordinary text of this size, for `maxFontSizeMultiplier`. */
export const textGrowth = (size: number): number => Math.max(2, TALLEST_TEXT / size);

/** The limit for a date, a count or a title of this size. */
export const figureGrowth = (size: number): number =>
  Math.max(1.2, Math.min(2.2, TALLEST_FIGURE / size));

export const iconGrowth = (fontScale: number): number => Math.min(2, Math.max(1, fontScale));
