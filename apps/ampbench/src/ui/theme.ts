import { Platform, useColorScheme, useWindowDimensions, type TextStyle } from 'react-native';
import { DARK, LIGHT, type BenchPalette } from './palette';

export type { BenchPalette } from './palette';

export const fonts = {
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  /** Working lines and figures: fixed-width so substituted values line up. */
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
} as const;

/** Unit labels read as small caps beside the figure. */
export const smallCaps: TextStyle = { fontVariant: ['small-caps'] };
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
/** Height of one ruled working line before the user's text scale is applied. */
export const RULE_STEP = 28;

export function useBenchTheme(): { p: BenchPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

/** Ruled-line height that grows with the system text size, so wrapped working never overlaps its rule. */
export function useRuleHeight(): number {
  const { fontScale } = useWindowDimensions();
  return Math.round(RULE_STEP * Math.max(1, fontScale));
}
