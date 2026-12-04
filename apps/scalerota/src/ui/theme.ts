import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme } from 'react-native';
import { DARK, LIGHT, type ScalePalette } from './palette';
import type { FeedStatus } from '../domain/roster';

export type { ScalePalette } from './palette';

export const fonts = {
  /** Slab display face for animal names — reads like a stamped enclosure label. */
  display: Platform.select({ ios: 'Rockwell', android: 'sans-serif-condensed', default: 'serif' }),
  /** Geometric caps for label strips, kickers and quick-action words. */
  label: Platform.select({ ios: 'Futura', android: 'sans-serif-medium', default: 'sans-serif' }),
  /** Humanist body text and figures. */
  body: Platform.select({ ios: 'Avenir Next', android: 'sans-serif', default: 'sans-serif' }),
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const MAX_WIDTH = 720;

export function useScaleTheme(): { p: ScalePalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function feedColor(p: ScalePalette, status: FeedStatus): string {
  switch (status) {
    case 'overdue': return p.overdue;
    case 'today': return p.today;
    case 'upcoming': return p.upcoming;
    case 'unlogged':
    case 'no-interval': return p.muted;
  }
}

export const FEED_WORD: Readonly<Record<FeedStatus, string>> = {
  overdue: 'PAST FEEDING DAY',
  today: 'FEEDING DAY',
  upcoming: 'ON ROTA',
  unlogged: 'NO FEED LOGGED',
  'no-interval': 'NO INTERVAL',
};

/** Tracks the system "Reduce Motion" setting so animations can be skipped. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => { if (alive) setReduced(v); })
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { alive = false; sub.remove(); };
  }, []);
  return reduced;
}
