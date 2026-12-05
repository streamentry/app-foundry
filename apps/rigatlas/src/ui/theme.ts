import { Platform, useColorScheme } from 'react-native';
import { DARK, LIGHT, type AtlasPalette } from './palette';
import type { IconName } from '@foundry/icons';
import type { DueStatus } from '../domain/due';
import type { ComponentKind, Meter } from '../domain/rig';

export type { AtlasPalette } from './palette';

export const fonts = {
  /** Geometric road-sign display face for titles, shields and section heads. */
  display: Platform.select({ ios: 'Futura', android: 'sans-serif-condensed', default: 'sans-serif' }),
  /** Clean travel-guide body text. */
  body: Platform.select({ ios: 'Avenir Next', android: 'sans-serif', default: 'sans-serif' }),
  /** Odometer drums, grid references and figures. */
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const MAX_CONTENT_WIDTH = 720;

export function useAtlasTheme(): { p: AtlasPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function statusColor(p: AtlasPalette, status: DueStatus): string {
  switch (status) {
    case 'overdue': return p.overdue;
    case 'soon': return p.soon;
    case 'ok': return p.ok;
    case 'unscheduled': return p.muted;
  }
}

export const STATUS_WORD: Readonly<Record<DueStatus, string>> = {
  overdue: 'OVERDUE',
  soon: 'DUE SOON',
  ok: 'NOT DUE',
  unscheduled: 'UNSCHEDULED',
};

export const STATUS_ICON: Readonly<Record<DueStatus, IconName>> = {
  overdue: 'overdue',
  soon: 'soon',
  ok: 'ok',
  unscheduled: 'calendar',
};

export const METER_ICON: Readonly<Record<Meter, IconName>> = {
  odometer: 'gauge',
  generator: 'bolt',
  engine: 'engine',
};

export const COMPONENT_ICON: Readonly<Record<ComponentKind, IconName>> = {
  generator: 'bolt',
  roof: 'home',
  tires: 'gauge',
  brakes: 'wrench',
  batteries: 'bolt',
  waterHeater: 'drop',
  slideOuts: 'swap',
  chassisOil: 'engine',
  lpSystem: 'flame',
  airCon: 'thermometer',
  other: 'wrench',
};
