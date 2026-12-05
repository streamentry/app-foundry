import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { DARK, LIGHT, type TailPalette } from './palette';
import type { DueStatus } from '../domain';

export type { TailPalette } from './palette';

/** Every number on screen uses fixed-width digits so logbook columns and readouts line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'], fontWeight: '600' };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const radius = 8;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;

export function useTailTheme(): { p: TailPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function statusColor(p: TailPalette, status: DueStatus): string {
  switch (status) {
    case 'overdue': return p.overdue;
    case 'soon': return p.soon;
    case 'ok': return p.ok;
    case 'unset': return p.muted;
  }
}
