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

let reduced = false;
AccessibilityInfo.isReduceMotionEnabled().then(
  (on) => {
    reduced = on;
  },
  () => undefined,
);
const watch = (tell: () => void): (() => void) => {
  const change = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => {
    reduced = on;
    tell();
  });
  return () => change.remove();
};
export const useReducedMotion = (): boolean => useSyncExternalStore(watch, () => reduced);
