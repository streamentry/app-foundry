import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { IconName } from '@foundry/icons';
import type { BillState, Station } from '../domain/index.ts';
import { DARK, LIGHT, type LedgerPalette } from './palette';

export type { LedgerPalette } from './palette';

/** System sans everywhere. The character comes from the paper-trail track, scale and tabular figures. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const ROW_MIN = 64;
export const RADIUS = { panel: 16, chip: 10 } as const;

/** Section and station labels: 13pt semibold, sentence case. */
export const microLabel: TextStyle = { fontSize: 13, fontWeight: '600', letterSpacing: 0.2 };

export function useLedgerTheme(): { p: LedgerPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function stateColor(p: LedgerPalette, state: BillState): string {
  switch (state) {
    case 'received': return p.muted;
    case 'matched': return p.accent;
    case 'pay': return p.waiting;
    case 'question': return p.question;
    case 'appealPrep': case 'appealSent': return p.waiting;
    case 'decided': return p.accent;
    case 'paid': case 'closed': return p.settled;
    case 'void': return p.void;
  }
}

export const STATE_ICON: Readonly<Record<BillState, IconName>> = {
  received: 'receipt', matched: 'document', pay: 'money', question: 'warning', paid: 'ok', appealPrep: 'list', appealSent: 'share',
  decided: 'certificate', closed: 'done', void: 'void',
};

export const STATION_ICON: Readonly<Record<Station, IconName>> = { 0: 'receipt', 1: 'document', 2: 'list', 3: 'done' };
