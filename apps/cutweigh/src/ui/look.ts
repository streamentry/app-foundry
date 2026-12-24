import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, useColorScheme, useWindowDimensions } from 'react-native';
import { board, paper, type Palette } from './palette.ts';

export const useColors = (): Palette => (useColorScheme() === 'dark' ? board : paper);

export const SIZE = { touch: 48, wet: 56, edge: 18, corner: 3, widest: 720 } as const;

/** Lying on its side, the page has the counter at its end instead of its foot. */
export function useSideways(): boolean {
  const { width, height } = useWindowDimensions();
  return width > height && width >= 560;
}
/** At large text sizes, what stood side by side goes under each other. */
export const useLargeText = (): boolean => useWindowDimensions().fontScale > 1.35;

/** Little room: a small phone, or large text on any. The page for weighing then keeps to the essentials. */
export function useTight(): boolean {
  const { height, fontScale } = useWindowDimensions();
  return height < 680 || fontScale > 1.35;
}

let reduced = false;
const told = new Set<() => void>();
function setReduced(on: boolean): void {
  if (on === reduced) return;
  reduced = on;
  told.forEach((tell) => tell());
}
// The first answer comes later than the first page, so it is announced like any change.
AccessibilityInfo.isReduceMotionEnabled().then(setReduced, () => undefined);
AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
const watch = (tell: () => void): (() => void) => {
  told.add(tell);
  return () => told.delete(tell);
};
export const useReducedMotion = (): boolean => useSyncExternalStore(watch, () => reduced);
