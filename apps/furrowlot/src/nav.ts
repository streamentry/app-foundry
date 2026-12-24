import { router, type Href } from 'expo-router';
import { isStrayTap } from './domain/tap.ts';

let movedAt = 0;
/** Called when a screen appears, so the second half of a double tap cannot reach what was behind it. */
export const arrived = (): void => {
  movedAt = Date.now();
};

/** Runs an action once, however often it is tapped. */
export function once(work: () => void): void {
  if (isStrayTap(movedAt, Date.now())) return;
  movedAt = Date.now();
  work();
}
export const go = (href: Href): void => once(() => router.push(href));
export const back = (): void => {
  if (router.canGoBack()) router.back();
};
