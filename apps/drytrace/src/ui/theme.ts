import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { DARK, LIGHT, type DryPalette } from './palette';
import type { PointStatus } from '../domain/drying';

export type { DryPalette } from './palette';

export const fonts = {
  /** Headings and numbers: the platform's system face (rounded where the OS offers it). */
  display: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
} as const;

/** Every number on screen uses fixed-width digits so readings line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const ROW_HEIGHT = 48;
export const CARD_RADIUS = 14;

export function useDryTheme(): { p: DryPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function statusColor(p: DryPalette, status: PointStatus): string {
  switch (status) {
    case 'atGoal': return p.dry;
    case 'drying': return p.wet;
    case 'notRead': return p.stale;
    case 'noGoal': return p.stale;
  }
}
