import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { IconName } from '@foundry/icons';
import type { Band, EventKind } from '../domain/index.ts';
import { DARK, LIGHT, type LabPalette } from './palette';

export type { LabPalette } from './palette';

/** Tabular figures keep columns of values aligned. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const RADIUS = { panel: 10, chip: 8, paper: 0 } as const;

/** Micro labels: 12pt uppercase with letter spacing. */
export const microLabel: TextStyle = { fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' };

export function useLabTheme(): { p: LabPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function bandColor(p: LabPalette, band: Band): string {
  switch (band) {
    case 'within': return p.accent;
    case 'noRange': return p.noRange;
    case 'above': return p.outside;
    case 'below': return p.outside;
  }
}

/** Neutral symbols: the range is the user's own, so 'within' is a gauge, not a check. Closest existing registry names. A dedicated arrow-up, arrow-down and pill symbol are listed in the report. */
export const BAND_ICON: Readonly<Record<Band, IconName>> = { within: 'gauge', above: 'chevronUp', below: 'chevronDown', noRange: 'info' };
export const EVENT_ICON: Readonly<Record<EventKind, IconName>> = { start: 'play', dose: 'swap', stop: 'stop' };
