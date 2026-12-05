import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { DARK, LIGHT, type FlarePalette } from './palette';
import type { DueStatus } from '../domain/site.ts';
import type { ResultValue } from '../domain/types.ts';

export type { FlarePalette } from './palette';

export const fonts = {
  /** Condensed caps for section headers and labels. */
  display: Platform.select({ ios: 'Avenir Next Condensed', android: 'sans-serif-condensed', default: 'sans-serif-condensed' }),
  /** System body text. */
  body: undefined,
} as const;

/** Counts and dates use fixed-width digits so they line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
/** The three result buttons are bigger than a normal target: they are used with gloves. */
export const RESULT_TARGET = 56;
/** Squared corners read as a printed form. */
export const RADIUS = 6;

export function useFlareTheme(): { p: FlarePalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function resultColor(p: FlarePalette, result: ResultValue): string {
  return result === 'pass' ? p.pass : result === 'deficient' ? p.deficient : p.na;
}

/** Red is for deficiencies only, so schedule status uses ink and accent and is always written in words. */
export function dueColor(p: FlarePalette, status: DueStatus): string {
  return status === 'overdue' || status === 'dueSoon' ? p.ink : status === 'scheduled' ? p.accent : p.muted;
}
