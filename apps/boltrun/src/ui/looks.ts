import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dark, light, type Colors } from './colors.ts';

export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light);

/** The face of printed tapes for figures and headings; the phone's own for the rest. No font file is shipped. */
export const TAPE_FACE = Platform.select({ ios: 'Futura-Medium', default: 'sans-serif-medium' });
export const REACH = 48;
export const SIDE = 18;
const COLUMN = 700;

/** Equal room on both sides, clear of a notch, and no wider than a worksheet on a tablet. */
export function useSides(): { readonly paddingHorizontal: number } {
  const { left, right } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return { paddingHorizontal: Math.max(SIDE + Math.max(left, right), (width - COLUMN) / 2) };
}
export const useLargeType = (): boolean => useWindowDimensions().fontScale > 1.4;

export function useLessMotion(): boolean {
  const [less, setLess] = useState(false);
  useEffect(() => {
    let gone = false;
    const hear = (on: boolean): void => {
      if (!gone) setLess(on);
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(hear, () => hear(false));
    const { remove } = AccessibilityInfo.addEventListener('reduceMotionChanged', hear);
    return () => {
      gone = true;
      remove();
    };
  }, []);
  return less;
}
