import { Platform, useColorScheme, useWindowDimensions, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DARK, LIGHT, type HoldPalette } from './palette.ts';
import type { IconName } from '@foundry/icons';
import type { BoardStatus } from '../domain/board.ts';
import type { Preset } from '../domain/presets.ts';
import { columnPadding, isShort, isSideways } from './layout.ts';

export type { HoldPalette } from './palette.ts';

/** System sans for words. Temperatures and headline numbers use the rounded cut on iOS, so they read as instrument figures. */
export const fonts = {
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  figure: Platform.select({ ios: 'ui-rounded', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
} as const;

export const radius = { chip: 8, control: 14, card: 18 } as const;

/** Every temperature uses fixed-width digits so columns and the keypad readout never jitter. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export function useHoldTheme(): { p: HoldPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

/** Short screens tighten the reading so every key stays in view. With large text the sheet scrolls instead. */
export function useShort(): boolean {
  const usable = useUsableHeight();
  const stacked = useStacked();
  return isShort(usable) && !stacked;
}

/** Window height between the status bar and the navigation bar or home indicator. */
export function useUsableHeight(): number {
  const { height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  return height - top - bottom;
}

/** Side padding for a full-width list, so its rows line up with the column of every other screen. */
export function useColumnPadding(): { paddingHorizontal: number } {
  const { width } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  return { paddingHorizontal: columnPadding(width, Math.max(left, right)) };
}

/** Two columns on a phone turned sideways. With large text one column scrolls instead. */
export function useSideways(): boolean {
  const { width, height, fontScale } = useWindowDimensions();
  return isSideways(width, height) && fontScale <= 1.3;
}

/** For labels in narrow tiles: a single word shrinks to fit instead of breaking in the middle, several words take two lines. */
export const tileLabel = (text: string) => ({ numberOfLines: /\s/.test(text.trim()) ? 2 : 1, adjustsFontSizeToFit: true, minimumFontScale: 0.7 });

/** Side-by-side columns stack when the reader has chosen large text, so words are never broken to fit. */
export function useStacked(): boolean {
  return useWindowDimensions().fontScale > 1.3;
}

export interface StatusLook { readonly ink: string; readonly soft: string; readonly icon: IconName }

/** Colour and symbol for a status. The word is always written next to them. */
export function statusLook(p: HoldPalette, status: BoardStatus): StatusLook {
  switch (status) {
    case 'out': return { ink: p.out, soft: p.outSoft, icon: 'warning' };
    case 'due': return { ink: p.due, soft: p.dueSoft, icon: 'clock' };
    case 'ok': return { ink: p.ok, soft: p.okSoft, icon: 'check' };
    case 'noLimits': return { ink: p.muted, soft: p.well, icon: 'edit' };
  }
}

const PRESET_ICONS: Readonly<Record<Preset, IconName>> = { fridge: 'fridge', freezer: 'snowflake', hot: 'flame' };

export function presetLook(p: HoldPalette, preset: Preset): StatusLook {
  return preset === 'hot' ? { ink: p.hot, soft: p.hotSoft, icon: PRESET_ICONS.hot } : { ink: p.cold, soft: p.coldSoft, icon: PRESET_ICONS[preset] };
}
