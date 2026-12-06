import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { IconName } from '@foundry/icons';
import type { Status } from '../domain/index.ts';
import { DARK, LIGHT, type BidPalette } from './palette';

export type { BidPalette } from './palette';

export const fonts = {
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  heading: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
} as const;

/** Fixed-width digits so money and areas line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;

export function useBidTheme(): { p: BidPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function statusColor(p: BidPalette, status: Status): string {
  switch (status) {
    case 'accepted': return p.accepted;
    case 'declined': return p.declined;
    case 'void': return p.void;
    case 'sent': return p.sent;
    case 'draft': return p.muted;
  }
}

/** Every status has a symbol as well as a word and a colour. */
export const STATUS_ICONS: Readonly<Record<Status, IconName>> = {
  draft: 'edit', sent: 'soon', accepted: 'done', declined: 'refuse', void: 'void',
};
