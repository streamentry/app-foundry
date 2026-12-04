import { Platform, useColorScheme } from 'react-native';
import { DARK, LIGHT, type AcrePalette } from './palette';
import type { DueStatus } from '../domain/property';

export type { AcrePalette } from './palette';

export const fonts = {
  /** Field-guide serif for headings. */
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
  /** Survey-notebook monospace for dates and figures. */
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;

export function useAcreTheme(): { p: AcrePalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function statusColor(p: AcrePalette, status: DueStatus): string {
  switch (status) {
    case 'overdue': return p.overdue;
    case 'soon': return p.soon;
    case 'scheduled': return p.scheduled;
    case 'unscheduled': return p.muted;
  }
}

export const STATUS_WORD: Readonly<Record<DueStatus, string>> = {
  overdue: 'OVERDUE',
  soon: 'DUE SOON',
  scheduled: 'ON TRACK',
  unscheduled: 'NO DATE',
};
