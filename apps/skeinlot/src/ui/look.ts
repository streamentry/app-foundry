import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dark, light, type Palette } from './palette.ts';

export const useInk = (): Palette => (useColorScheme() === 'dark' ? dark : light);

/** The book face of a printed ball band, and the rounded one for small print. Both come with the phone. */
export const BOOK = Platform.select({ ios: 'ui-serif', default: 'serif' });
export const PRINT = Platform.select({ ios: 'ui-rounded', default: 'sans-serif' });

export const TOUCH = 48;
export const EDGE = 20;
const WIDEST = 680;

/** Text starts here on every band. On a wide screen the bands still run off both edges, but the text stays together. */
export function useEdges(): { readonly paddingStart: number; readonly paddingEnd: number } {
  const { width } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const spare = Math.max(0, (width - left - right - WIDEST) / 2);
  const side = Math.max(left, right) + Math.max(EDGE, spare);
  return { paddingStart: side, paddingEnd: side };
}

/** Large system text: things that stood side by side go under each other. */
export const useBigText = (): boolean => useWindowDimensions().fontScale > 1.35;

export function useStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    let here = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (on) => here && setStill(on),
      () => undefined,
    );
    const change = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => {
      here = false;
      change.remove();
    };
  }, []);
  return still;
}
