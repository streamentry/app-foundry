import { Platform, useColorScheme, useWindowDimensions, type TextStyle } from 'react-native';
import { DARK, LIGHT, type HoldPalette } from './palette.ts';
import type { BoardStatus } from '../domain/board.ts';

export type { HoldPalette } from './palette.ts';

/** System sans throughout; the numerals do the work. */
export const fonts = {
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  figure: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
} as const;

/** Every temperature uses fixed-width digits so columns and the keypad readout never jitter. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
/** Unit rows are 72pt tall at the default text size and grow with the system font scale. */
export const ROW_HEIGHT = 72;

export function useHoldTheme(): { p: HoldPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

/** Compact layouts (short screens or large text) shrink spacing before anything leaves the screen. */
export function useCompact(): boolean {
  const { height, fontScale } = useWindowDimensions();
  return height < 700 || fontScale > 1.3;
}

export function statusColor(p: HoldPalette, status: BoardStatus): string {
  switch (status) {
    case 'out': return p.out;
    case 'due': return p.due;
    case 'ok': return p.ok;
    case 'noLimits': return p.muted;
  }
}
