import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { IconName } from '@foundry/icons';
import type { AllowanceState, RoomKind, Status } from '../domain/index.ts';
import { DARK, LIGHT, type WalkPalette } from './palette';

export type { WalkPalette } from './palette';

export const fonts = {
  /** Serif for bid titles, room names and the bid total. */
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
  /** System sans for lines, labels and controls. */
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  /** Medium-weight system face for buttons and labels. */
  label: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
} as const;

/** Money always uses fixed-width digits so columns line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const CONTENT_MAX = 720;

export function useWalkTheme(): { p: WalkPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function statusColor(p: WalkPalette, status: Status): string {
  switch (status) {
    case 'accepted': return p.within;
    case 'declined': return p.over;
    case 'void': return p.void;
    case 'draft':
    case 'presented': return p.pending;
  }
}

export const STATUS_ICON: Readonly<Record<Status, IconName>> = {
  draft: 'edit', presented: 'soon', accepted: 'ok', declined: 'refuse', void: 'void',
};

export function allowanceColor(p: WalkPalette, state: AllowanceState): string {
  switch (state) {
    case 'over': return p.over;
    case 'within': return p.within;
    case 'open': return p.pending;
    case 'none': return p.muted;
  }
}

export const ALLOWANCE_ICON: Readonly<Record<AllowanceState, IconName>> = {
  none: 'info', open: 'todo', within: 'done', over: 'warning',
};

/** Room pictograms come from the platform symbol sets through @foundry/icons. */
export const ROOM_ICON: Readonly<Record<RoomKind, IconName>> = {
  kitchen: 'fridge', bath: 'bathtub', bedroom: 'bed', living: 'sofa', exterior: 'tree', basement: 'stairs', other: 'door',
};
