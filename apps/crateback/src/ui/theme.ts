import { useEffect, useState } from 'react';
import { AccessibilityInfo, useColorScheme, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dark, light, type Palette } from './palette.ts';

export const usePalette = (): Palette => (useColorScheme() === 'dark' ? dark : light);

/** Controls are slightly rounded; stubs and rows are square, like paper. */
export const CORNER = 6;
export const TOUCH = 48;
export const MARGIN = 16;
/** A docket stays docket-sized on a tablet. */
export const PAGE_WIDTH = 720;

/** Margins that also clear the notch in landscape. */
export function useMargins(): { readonly paddingLeft: number; readonly paddingRight: number } {
  const { left, right } = useSafeAreaInsets();
  return { paddingLeft: MARGIN + left, paddingRight: MARGIN + right };
}

const LARGE_TEXT = 1.35;
/** True when side-by-side content should stack because the phone's text is set large. */
export const useLargeText = (): boolean => useWindowDimensions().fontScale >= LARGE_TEXT;

export function useStillness(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill, () => undefined);
    const heard = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => heard.remove();
  }, []);
  return still;
}
