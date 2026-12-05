import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { DARK, LIGHT, type PitchPalette } from './palette';

export type { PitchPalette } from './palette';

export const fonts = {
  /** Serif display face for job titles and totals labels. */
  display: Platform.select({ ios: 'Charter', android: 'serif', default: 'serif' }),
} as const;

/** Every number on screen uses fixed-width digits so takeoff columns line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
/** Four-point corners throughout. */
export const RADIUS = 4;

export function usePitchTheme(): { p: PitchPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}
