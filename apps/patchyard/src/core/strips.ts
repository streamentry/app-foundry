/** Strips are cut across the usable width of the fabric, then cut again into pieces. */

export function perStrip(usable: number, length: number): number {
  const n = Math.floor(usable / length);
  if (n < 1) throw new RangeError('A piece is longer than the fabric is wide.');
  return n;
}

export const stripsFor = (pieces: number, length: number, usable: number): number =>
  pieces === 0 ? 0 : Math.ceil(pieces / perStrip(usable, length));

/** Strips to join end to end for `total` length, when each join uses up `loss`. */
export const joinedStrips = (total: number, usable: number, loss: number): number =>
  total <= 0 ? 0 : Math.max(1, Math.ceil((total - loss) / (usable - loss)));
