/**
 * How far text and icons follow the phone's text size. Everything at least doubles unless it is already large.
 * The limits keep the order of importance: without them, small print outgrows a name and a word breaks across lines.
 */

const TALLEST_TEXT = 40;
const TALLEST_FIGURE = 56;

/** The limit for ordinary text of this size, for `maxFontSizeMultiplier`. */
export const textGrowth = (size: number): number => Math.max(2, TALLEST_TEXT / size);

/** The limit for a printed figure or title of this size. */
export const figureGrowth = (size: number): number => Math.max(1.3, Math.min(2.2, TALLEST_FIGURE / size));

export const iconGrowth = (fontScale: number): number => Math.min(2, Math.max(1, fontScale));

/** At the accessibility sizes, what sits side by side is stacked instead. */
export const isLargeText = (fontScale: number): boolean => fontScale >= 1.5;
