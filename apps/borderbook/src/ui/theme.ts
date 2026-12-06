import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { IconName } from '@foundry/icons';
import type { RuleState } from '../domain/index.ts';
import { DARK, LIGHT, type BorderPalette } from './palette';

export type { BorderPalette } from './palette';

/** A sturdy serif for rule names (Georgia on iOS, the platform serif on Android). Everything else is the system sans. */
export const serif: TextStyle = { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' };
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const ROW_MIN = 56;
export const RADIUS = { panel: 12, chip: 8 } as const;

/** Micro labels: 12pt uppercase with letter spacing. */
export const microLabel: TextStyle = { fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' };

export function useBorderTheme(): { p: BorderPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function ruleColor(p: BorderPalette, state: RuleState): string {
  switch (state) {
    case 'WITHIN': return p.within;
    case 'NEAR': return p.near;
    case 'AT_LIMIT': return p.near;
    case 'OVER': return p.over;
  }
}

export const RULE_ICON: Readonly<Record<RuleState, IconName>> = { WITHIN: 'ok', NEAR: 'soon', AT_LIMIT: 'warning', OVER: 'overdue' };
