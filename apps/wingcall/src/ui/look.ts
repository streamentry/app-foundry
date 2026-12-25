import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Platform,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { useCalendars } from 'expo-localization';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { House } from '../domain/types.ts';
import { useStore } from '../state/store.ts';
import { GEL_TINTS, dark, light, type Palette } from './palette.ts';

export const useInk = (): Palette => (useColorScheme() === 'dark' ? dark : light);

/** The tint of a setup. Decoration: its name always stands beside it. */
export function useGel(house: House): (setupId: string) => string {
  const tints = GEL_TINTS[useColorScheme() === 'dark' ? 'dark' : 'light'];
  return (id) =>
    tints[house.setups.find((s) => s.id === id)?.gel ?? 0] ?? tints[0] ?? 'transparent';
}

/** Digits that line up down a margin. */
export const TYPED = Platform.select({ ios: 'Menlo', default: 'monospace' });
export const TOUCH = 48;
/** The margin that holds the clock. */
export const MARGIN = 74;
export const EDGE = 16;
export const WIDEST = 720;

/** Side padding: the page keeps a readable width on a tablet and clear of a notch in landscape. */
export function useSides(): { readonly paddingStart: number; readonly paddingEnd: number } {
  const { width } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const side = Math.max(left, right, (width - WIDEST) / 2, 0) + EDGE;
  return { paddingStart: side, paddingEnd: side };
}
/** Text so large that things have to stand under each other. */
export const useLarge = (): boolean => useWindowDimensions().fontScale > 1.5;
/** The margin grows with the digits in it. */
export const useMargin = (): number =>
  Math.round(MARGIN * Math.min(1.5, Math.max(1, useWindowDimensions().fontScale)));
/** A phone on its side, or very large text: what usually stays in place has to scroll with the rest. */
export function useTight(): boolean {
  const { height, fontScale } = useWindowDimensions();
  return height < 560 || fontScale > 1.5;
}

/** The person asked the phone for less motion. */
export function useStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => mounted && setStill(on))
      .catch(() => undefined);
    const change = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => {
      mounted = false;
      change.remove();
    };
  }, []);
  return still;
}

export function useH24(): boolean {
  const { clock } = useStore().settings;
  const [calendar] = useCalendars();
  return clock === 'phone' ? calendar?.uses24hourClock === true : clock === '24';
}

/** The time now, anew every so often and as soon as the app is in front again. */
export function useNow(every: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = (): void => setNow(Date.now());
    const timer = setInterval(tick, every);
    const front = AppState.addEventListener('change', (s) => s === 'active' && tick());
    return () => {
      clearInterval(timer);
      front.remove();
    };
  }, [every]);
  return now;
}
