import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { DARK, LIGHT, type ChartPalette } from './palette';
import type { DueStatus, ExpiryStatus } from '../domain';

export type { ChartPalette } from './palette';

/**
 * Two platform families only. Futura (Android: condensed sans) is the chart title-block lettering;
 * Avenir Next italic with tabular figures (Android: medium sans italic) sets soundings — hours,
 * dates and money. Body copy uses the system font so Dynamic Type and font scaling behave natively.
 */
export const fonts = {
  title: Platform.select({ ios: 'Futura', android: 'sans-serif-condensed', default: 'sans-serif' }),
  sounding: Platform.select({ ios: 'Avenir Next', android: 'sans-serif-medium', default: 'sans-serif' }),
} as const;

/** Chart-sounding numerals: italic, tabular so columns of figures align. */
export const soundingText: TextStyle = { fontFamily: fonts.sounding, fontStyle: 'italic', fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;

export function useChartTheme(): { p: ChartPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export type Tone = 'overdue' | 'soon' | 'ahead' | 'none';

export function toneColor(p: ChartPalette, tone: Tone): string {
  switch (tone) {
    case 'overdue': return p.overdue;
    case 'soon': return p.soon;
    case 'ahead': return p.ahead;
    case 'none': return p.muted;
  }
}

export const SERVICE_WORD: Readonly<Record<DueStatus, string>> = {
  overdue: 'OVERDUE',
  soon: 'DUE SOON',
  ahead: 'AHEAD',
  none: 'NOT COUNTING',
};

export const EXPIRY_WORD: Readonly<Record<ExpiryStatus, string>> = {
  expired: 'EXPIRED',
  expiring: 'EXPIRING',
  current: 'BEFORE EXPIRY',
};

export const EXPIRY_TONE: Readonly<Record<ExpiryStatus, Tone>> = {
  expired: 'overdue',
  expiring: 'soon',
  current: 'ahead',
};
