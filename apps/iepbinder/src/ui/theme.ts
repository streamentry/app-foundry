import { I18nManager, Platform, useColorScheme, type TextStyle } from 'react-native';
import type { IconName } from '@foundry/icons';
import type { ActionDisplay, ClaimStatus, IncidentStatus } from '../domain/index.ts';
import { DARK, LIGHT, type BinderPalette } from './palette';

export type { BinderPalette } from './palette';

export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

/** Page titles and big figures use a serif face; everything else is system sans. */
export const SERIF = Platform.select({ ios: 'Georgia', default: 'serif' });

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const ROW_MIN = 64;
export const RADIUS = { panel: 12, chip: 8, tab: 8 } as const;
export const isRTL = (): boolean => I18nManager.isRTL;

/** Micro labels: 12pt uppercase with letter spacing. */
export const microLabel: TextStyle = { fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' };

export function useBinderTheme(): { p: BinderPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export type TabId = 'overview' | 'meetings' | 'incidents' | 'claims';

export interface Tone { readonly color: string; readonly icon: IconName; readonly label: string }

export function actionTone(p: BinderPalette, display: ActionDisplay, label: string): Tone {
  switch (display) {
    case 'open': return { color: p.accent, icon: 'todo', label };
    case 'dueSoon': return { color: p.dueSoon, icon: 'soon', label };
    case 'overdue': return { color: p.overdue, icon: 'overdue', label };
    case 'done': return { color: p.done, icon: 'done', label };
    case 'dropped': return { color: p.closed, icon: 'void', label };
  }
}

export function incidentTone(p: BinderPalette, status: IncidentStatus, label: string): Tone {
  switch (status) {
    case 'logged': return { color: p.accent, icon: 'note', label };
    case 'followUp': return { color: p.dueSoon, icon: 'bell', label };
    case 'closed': return { color: p.closed, icon: 'done', label };
  }
}

export function claimTone(p: BinderPalette, status: ClaimStatus, label: string): Tone {
  switch (status) {
    case 'unsubmitted': return { color: p.accent, icon: 'document', label };
    case 'submitted': return { color: p.dueSoon, icon: 'clock', label };
    case 'reimbursed': return { color: p.done, icon: 'ok', label };
    case 'partly': return { color: p.dueSoon, icon: 'coins', label };
    case 'denied': return { color: p.overdue, icon: 'close', label };
    case 'resubmitted': return { color: p.dueSoon, icon: 'restore', label };
    case 'closed': return { color: p.closed, icon: 'void', label };
  }
}
