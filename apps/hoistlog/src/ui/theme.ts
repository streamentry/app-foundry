import { Platform, useColorScheme, useWindowDimensions, type TextStyle } from 'react-native';
import type { TaskStatus } from '../domain';
import { DARK, LIGHT, type HoistPalette } from './palette';

export type { HoistPalette } from './palette';

export const fonts = {
  /** Condensed heavy caps for unit IDs, labels and headings. */
  display: Platform.select({ ios: 'Avenir Next Condensed', android: 'sans-serif-condensed', default: 'sans-serif-condensed' }),
  /** System sans body. */
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  figure: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
} as const;

/** Counts and dates use fixed-width digits so columns line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;

export function useHoistTheme(): { p: HoistPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

/** Large system text switches the shaft stack to a plain list so nothing is clipped. */
export function useLargeText(): boolean {
  return useWindowDimensions().fontScale >= 1.3;
}

export function statusColor(p: HoistPalette, status: TaskStatus): string {
  switch (status) {
    case 'overdue': return p.overdue;
    case 'dueMonth': return p.due;
    case 'ok': return p.ok;
    case 'noDate': return p.muted;
  }
}
