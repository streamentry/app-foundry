import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { dark, light, type Ink } from './palette.ts';

export const useInk = (): Ink => (useColorScheme() === 'dark' ? dark : light);

/** Menu-board figures in each platform's own heavy geometric face, so no font file is shipped. */
export const figure: TextStyle = {
  fontFamily: Platform.select({ ios: 'Futura-Bold', default: 'sans-serif-black' }),
  fontVariant: ['tabular-nums'],
};
export const CARD = 16;
export const PILL = 28;

/** Side padding that keeps content clear of the notch in landscape. */
export const sides = (inset: { readonly left: number; readonly right: number }) => ({ paddingLeft: 16 + inset.left, paddingRight: 16 + inset.right });
