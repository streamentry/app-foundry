import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { DARK, LIGHT, type LogPalette } from './palette';

export type { LogPalette } from './palette';

/** System humanist sans everywhere. Character comes from calm weight contrast, muted tabular times and the day spine. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const ROW_MIN = 56;
export const RADIUS = { panel: 12, chip: 10, sheet: 20 } as const;

/** Section labels: 13pt, medium weight, sentence case. No all-caps headings. */
export const microLabel: TextStyle = { fontSize: 13, fontWeight: '500', letterSpacing: 0.2 };

export function useLogTheme(): { p: LogPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}
