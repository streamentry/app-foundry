import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { Status } from '../domain/index.ts';
import { DARK, LIGHT, type SlipPalette } from './palette';

export type { SlipPalette } from './palette';

export const fonts = {
  /** Typewriter-adjacent face for CO numbers and every amount. */
  mono: Platform.select({ ios: 'Courier New', android: 'monospace', default: 'monospace' }),
  /** System sans for body copy and labels. */
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  /** Heavier system face for headings. */
  heading: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
} as const;

/** Fixed-width digits so amounts line up in the ledger. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;

export function useSlipTheme(): { p: SlipPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function statusColor(p: SlipPalette, status: Status): string {
  switch (status) {
    case 'approved': return p.approved;
    case 'rejected': return p.rejected;
    case 'void': return p.void;
    case 'draft':
    case 'sent': return p.pending;
  }
}
