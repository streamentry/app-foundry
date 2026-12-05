import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { IconName } from '@foundry/icons';
import type { InvoiceStatus, JobStatus } from '../domain/index.ts';
import { DARK, LIGHT, type CabPalette } from './palette';

export type { CabPalette } from './palette';

/** System sans everywhere. The character comes from scale, tabular figures and the pinned total, not from a custom face. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const ROW_MIN = 56;
export const RADIUS = { panel: 12, chip: 8 } as const;

/** Micro labels: 12pt uppercase with letter spacing. */
export const microLabel: TextStyle = { fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' };

export function useCabTheme(): { p: CabPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function jobColor(p: CabPalette, status: JobStatus): string {
  switch (status) {
    case 'draft': return p.muted;
    case 'sent': return p.accent;
    case 'accepted': return p.paid;
    case 'declined': return p.declined;
    case 'invoiced': return p.owed;
    case 'partly': return p.owed;
    case 'paid': return p.paid;
    case 'void': return p.void;
  }
}

export const JOB_ICON: Readonly<Record<JobStatus, IconName>> = {
  draft: 'edit', sent: 'share', accepted: 'done', declined: 'close', invoiced: 'receipt', partly: 'coins', paid: 'ok', void: 'void',
};

export const INVOICE_ICON: Readonly<Record<InvoiceStatus, IconName>> = { open: 'receipt', partly: 'coins', paid: 'ok', void: 'void' };
