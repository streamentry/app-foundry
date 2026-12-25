export const STRIPE = 16;
/** How many slanted stripes cover a bar of this width. */
export const stripeCount = (width: number): number =>
  width <= 0 ? 0 : Math.ceil(width / STRIPE) + 2;
