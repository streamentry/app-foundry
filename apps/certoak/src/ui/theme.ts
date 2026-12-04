import { Platform, useColorScheme, type TextStyle } from 'react-native';
import { DARK, LIGHT, type OakPalette } from './palette';
import type { CycleStatus } from '../domain/certs';

export type { OakPalette } from './palette';

export const fonts = {
  /** Condensed instrument-label face for headings, caps labels and the ledger header. */
  display: Platform.select({ ios: 'Avenir Next Condensed', android: 'sans-serif-condensed', default: 'sans-serif-condensed' }),
  /** Humanist geometric body face. */
  body: Platform.select({ ios: 'Avenir Next', android: 'sans-serif', default: 'sans-serif' }),
  /** Readout face: same family, medium weight, always with tabular numerals. */
  figure: Platform.select({ ios: 'Avenir Next', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
} as const;

/** Every number on screen uses fixed-width digits so columns and readouts line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;

export function useOakTheme(): { p: OakPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function statusColor(p: OakPalette, status: CycleStatus): string {
  switch (status) {
    case 'complete': return p.complete;
    case 'onPace': return p.signal;
    case 'behind': return p.behind;
    case 'endedShort': return p.ended;
    case 'noTarget': return p.muted;
  }
}

export const STATUS_WORD: Readonly<Record<CycleStatus, string>> = {
  complete: 'TARGET MET',
  onPace: 'ON PACE',
  behind: 'BEHIND PACE',
  endedShort: 'ENDED SHORT',
  noTarget: 'NO TARGET',
};
