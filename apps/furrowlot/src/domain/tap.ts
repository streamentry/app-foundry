/** Longer than a double tap plus the closing slide of a sheet, shorter than a considered next step. */
const SETTLE_MS = 600;

/**
 * Save on one screen and Weigh crate or Send on the screen below share one spot, so the second half of a
 * double tap lands on the wrong button. True while a tap is too close to the screen coming back to be meant for it.
 */
export const isStrayTap = (shownAt: number, now: number): boolean =>
  now >= shownAt && now - shownAt < SETTLE_MS;
