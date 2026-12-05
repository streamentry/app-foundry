import { AccessibilityInfo, Platform, useColorScheme, type TextStyle } from 'react-native';
import { useEffect, useState } from 'react';
import { DARK, LIGHT, type CoilPalette } from './palette';
import type { Status } from '../domain/calc';

export type { CoilPalette } from './palette';

export const fonts = {
  /** Labels, headings and body: the platform's own sans, in small caps with tracking for labels. */
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  /** Computed readouts: system monospace digits so columns of figures line up. */
  figure: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
} as const;

/** Every number on screen uses fixed-width digits so readouts line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const FIELD_HEIGHT = 56;
export const RADIUS = 10;

export function useCoilTheme(): { p: CoilPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (active) setReduced(v); }).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { active = false; sub.remove(); };
  }, []);
  return reduced;
}

export function statusColor(p: CoilPalette, status: Status): string {
  switch (status) {
    case 'within': return p.within;
    case 'high':
    case 'low': return p.outside;
    case 'noTarget':
    case 'needsInput': return p.muted;
  }
}
