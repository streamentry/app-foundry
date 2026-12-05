import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { IconName } from '@foundry/icons';
import type { ClaimStatus, SessionStatus } from '../domain/index.ts';
import { DARK, LIGHT, TINT_KEYS, type UnitPalette } from './palette';

export type { UnitPalette } from './palette';

/** System sans everywhere. The character comes from the dial, scale and tabular figures. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };
/** Monospaced digits so the lines of unit arithmetic align in columns. */
export const mono: TextStyle = { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const ROW_MIN = 56;
export const RADIUS = { panel: 14, chip: 10, pill: 999 } as const;

/** Micro labels: 12pt uppercase with letter spacing. */
export const microLabel: TextStyle = { fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' };

export function useUnitTheme(): { p: UnitPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function tintAt(p: UnitPalette, index: number): string {
  return p[TINT_KEYS[((index % TINT_KEYS.length) + TINT_KEYS.length) % TINT_KEYS.length] ?? 'tint1'];
}

export function sessionColor(p: UnitPalette, status: SessionStatus): string {
  switch (status) {
    case 'running': return p.accent;
    case 'paused': return p.belowThreshold;
    case 'finished': return p.ink;
    case 'logged': return p.counted;
  }
}

export const SESSION_ICON: Readonly<Record<SessionStatus, IconName>> = { running: 'play', paused: 'clock', finished: 'done', logged: 'locked' };

export function claimColor(p: UnitPalette, status: ClaimStatus): string {
  switch (status) {
    case 'submitted': return p.accent;
    case 'paid': return p.counted;
    case 'denied': return p.denied;
    case 'appealed': return p.belowThreshold;
    case 'upheld': return p.denied;
    case 'writtenOff': return p.closed;
  }
}

export const CLAIM_ICON: Readonly<Record<ClaimStatus, IconName>> = {
  submitted: 'share', paid: 'ok', denied: 'close', appealed: 'history', upheld: 'overdue', writtenOff: 'void',
};
