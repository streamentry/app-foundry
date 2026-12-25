import type { Bin } from '../logic/shop.ts';

let landing: Bin | null = null;

/** A core was logged into this bin. The board opens it next, so that the new tag is what the owner sees. */
export const landIn = (bin: Bin): void => {
  landing = bin;
};
export function takeLandingBin(): Bin | null {
  const bin = landing;
  landing = null;
  return bin;
}
