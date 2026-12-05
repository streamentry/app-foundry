import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { DARK, LIGHT, type BeadPalette } from './palette';
import type { ContinuityStatus } from '../domain';

export type { BeadPalette } from './palette';

export const fonts = {
  /** Heavy condensed caps for stamps and labels. */
  stamp: Platform.select({ ios: 'Avenir Next Condensed', android: 'sans-serif-condensed', default: 'sans-serif-condensed' }),
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
} as const;

/** Every day count uses fixed-width digits so columns line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;

export function useBeadTheme(): { p: BeadPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function statusColor(p: BeadPalette, status: ContinuityStatus | null): string {
  switch (status) {
    case 'ok': return p.accept;
    case 'dueSoon': return p.soon;
    case 'lapsed': return p.reject;
    case null: return p.muted;
  }
}
