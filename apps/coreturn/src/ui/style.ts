import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Platform,
  useColorScheme,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayOf, type Day } from '../logic/day.ts';
import { DAY_PAINT, NIGHT_PAINT, type Paint } from './paint.ts';

export const usePaint = (): Paint => (useColorScheme() === 'dark' ? NIGHT_PAINT : DAY_PAINT);

/** The leaning figures of the board. Both faces come with the system. */
export const LEAN: TextStyle =
  Platform.OS === 'ios'
    ? { fontFamily: 'AvenirNext-HeavyItalic' }
    : { fontFamily: 'sans-serif-black', fontStyle: 'italic' };

export const TARGET = 48;
const GUTTER = 14;
const WIDEST = 680;
/** Room at both sides: clear of the notch, and never wider than a board should be on a tablet. */
export function useSides(): { readonly paddingStart: number; readonly paddingEnd: number } {
  const { left, right } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const side = Math.max(GUTTER + Math.max(left, right), (width - WIDEST) / 2);
  return { paddingStart: side, paddingEnd: side };
}

/** Text is set so large that things stand under each other instead of side by side. */
export const useTallText = (): boolean => useWindowDimensions().fontScale > 1.35;

export function useCalm(): boolean {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    let here = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (on) => here && setCalm(on),
      () => undefined,
    );
    const change = AccessibilityInfo.addEventListener('reduceMotionChanged', setCalm);
    return () => {
      here = false;
      change.remove();
    };
  }, []);
  return calm;
}

/** Today, also when the app was left open over midnight. */
export function useToday(): Day {
  const [today, setToday] = useState(() => dayOf(new Date()));
  useEffect(() => {
    const check = (): void => setToday(dayOf(new Date()));
    const tick = setInterval(check, 60_000);
    const front = AppState.addEventListener('change', check);
    return () => {
      clearInterval(tick);
      front.remove();
    };
  }, []);
  return today;
}
