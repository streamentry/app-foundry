import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { dark, light, type Ink } from './palette.ts';

export type { Ink } from './palette.ts';
export const useInk = (): Ink => (useColorScheme() === 'dark' ? dark : light);

/** Printed-label figures: the platform's own condensed face, so no font file is shipped. */
export const figure: TextStyle = {
  fontFamily: Platform.select({ ios: 'AvenirNextCondensed-Bold', default: 'sans-serif-condensed' }),
  fontWeight: Platform.OS === 'ios' ? undefined : '700',
  fontVariant: ['tabular-nums'],
};
export const RADIUS = 5;
export const EDGE = 2;

/** Side padding that keeps content clear of the notch in landscape. */
export const sides = (inset: { readonly left: number; readonly right: number }) => ({ paddingLeft: 16 + inset.left, paddingRight: 16 + inset.right });
