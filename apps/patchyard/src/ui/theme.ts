import { Platform, useColorScheme, useWindowDimensions, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { stacks } from '../core/scale.ts';
import { dark, light, type Palette } from './palette.ts';

export const usePalette = (): Palette => (useColorScheme() === 'dark' ? dark : light);
export const RADIUS = 16;
export const GUTTER = 18;

/** Titles and figures: the system's own rounded face on iOS, Roboto Medium on Android. No font files. */
export const rounded: TextStyle =
  Platform.OS === 'ios'
    ? { fontFamily: 'ui-rounded', fontWeight: '700' }
    : { fontFamily: 'sans-serif-medium' };

/** At large text sizes, what sits side by side is stacked. */
export const useStacked = (): boolean => stacks(useWindowDimensions().fontScale);

/** Side padding clear of the notch when the phone is on its side. */
export function useSides(): { readonly paddingStart: number; readonly paddingEnd: number } {
  const { left, right } = useSafeAreaInsets();
  const side = GUTTER + Math.max(left, right);
  return { paddingStart: side, paddingEnd: side };
}
