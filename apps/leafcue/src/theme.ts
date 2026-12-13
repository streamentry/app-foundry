import { Platform, useColorScheme } from 'react-native';
import type { IconName } from '@foundry/icons';
import { dark, light, type Tone } from './palette';
import type { Spot, Status } from './domain';

export { dark, light, type Tone };

export function useTone(): Tone {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Headings and the big count: a friendly humanist face, system sans elsewhere. */
export const display = Platform.select({ ios: 'Avenir Next', android: 'sans-serif-medium', default: undefined });
export const numeric = { fontFamily: display, fontVariant: ['lining-nums' as const, 'tabular-nums' as const] };

export const SPOT_ICON: Record<Spot, IconName> = {
  living: 'sofa', bedroom: 'bed', kitchen: 'fridge', bath: 'bathtub', office: 'business', outdoor: 'tree',
};
export const SPOT_LABEL: Record<Spot, string> = {
  living: 'Living room', bedroom: 'Bedroom', kitchen: 'Kitchen', bath: 'Bathroom', office: 'Office', outdoor: 'Outdoor',
};

export interface StatusLook { icon: IconName; fg: string; bg: string }
/** Every status pairs a colour with its own symbol and a word, never colour alone. */
export function statusLook(status: Status, t: Tone): StatusLook {
  switch (status) {
    case 'late': return { icon: 'overdue', fg: t.late, bg: t.lateTint };
    case 'today': return { icon: 'drop', fg: t.today, bg: t.todayTint };
    case 'soon': return { icon: 'clock', fg: t.soon, bg: t.soonTint };
    default: return { icon: 'ok', fg: t.accent, bg: t.okTint };
  }
}
