import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { IconName } from '@foundry/icons';
import { DARK, LIGHT, type LedgerPalette } from './palette';

export type { LedgerPalette } from './palette';

/** The whole tape is set in a monospaced face so the columns align like a printout. */
export const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });
export const mono: TextStyle = { fontFamily: MONO, fontVariant: ['tabular-nums'] };
/** Tabular figures in the system face, for the forms. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const ROW_MIN = 56;
/** Tape lines are 44pt tall, with 1pt rules and no corner radius. */
export const TAPE_LINE = 44;
export const RADIUS = { panel: 12, chip: 8 } as const;

/** Micro labels: 12pt uppercase with letter spacing. */
export const microLabel: TextStyle = { fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' };

export function useLedgerTheme(): { p: LedgerPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

/** Category glyphs: the starter categories have their own symbol, any category the owner adds uses the tag. */
const CATEGORY_ICONS: Readonly<Record<string, IconName>> = {
  'cat-sales': 'cart', 'cat-fees': 'card', 'cat-supplies': 'box', 'cat-travel': 'travel', 'cat-equipment': 'wrench', 'cat-rent': 'home',
  'cat-phone': 'call', 'cat-other': 'tag',
};

export const categoryIcon = (id: string): IconName => CATEGORY_ICONS[id] ?? 'tag';
