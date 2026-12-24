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
import { DAY, NIGHT, type Tint } from './tint.ts';

export const useTint = (): Tint => (useColorScheme() === 'dark' ? NIGHT : DAY);

/** Condensed and bold, like a fleet number on a machine. Both faces come with the system. */
export const STENCIL: TextStyle =
  Platform.OS === 'ios'
    ? { fontFamily: 'HelveticaNeue-CondensedBold' }
    : { fontFamily: 'sans-serif-condensed', fontWeight: '700' };

export const TOUCH = 48;
export const CORNER = 12;
/** The gutter between the two frames of a pair. */
export const GUTTER = 3;
const EDGE = 16;
const COLUMN = 640;

/** Room beside text: clear of the notch, and a readable column on a tablet. Pictures ignore it. */
export function useEdges(): { readonly paddingStart: number; readonly paddingEnd: number } {
  const { left, right } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const room = Math.max(EDGE + Math.max(left, right), (width - COLUMN) / 2);
  return { paddingStart: room, paddingEnd: room };
}
/** The phone's text is set so large that two columns become one. */
export const useBigText = (): boolean => useWindowDimensions().fontScale > 1.35;

export function useStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill, () => undefined);
    const heard = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => heard.remove();
  }, []);
  return still;
}

const MINUTE = 60_000;
/** The time, fresh enough for "Due tomorrow" on a page that stays open. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tell = (): void => setNow(Date.now());
    const clock = setInterval(tell, MINUTE);
    const front = AppState.addEventListener('change', tell);
    return () => {
      clearInterval(clock);
      front.remove();
    };
  }, []);
  return now;
}
