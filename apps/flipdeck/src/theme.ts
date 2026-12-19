import { Platform, useColorScheme } from 'react-native';
import { dark, light, type Tone } from './palette';
import type { Grade } from './domain';
import type { IconName } from '@foundry/icons';
import { t as S } from './i18n';

export { dark, light, type Tone };

export function useTone(): Tone {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Headings and counts: a rounded humanist face on iOS, system sans on Android. */
export const display = Platform.select({ ios: 'Avenir Next', android: 'sans-serif-medium', default: undefined });
export const numeric = { fontFamily: display, fontVariant: ['lining-nums' as const, 'tabular-nums' as const] };
/** Card text: a serif, like printed index cards. */
export const cardFont = Platform.select({ ios: 'Georgia', android: 'serif', default: undefined });

export interface GradeLook { icon: IconName; label: string; fg: string; bg: string }
/** Each grade is colour plus symbol plus word. */
export function gradeLook(g: Grade, t: Tone): GradeLook {
  switch (g) {
    case 'again': return { icon: 'undo', label: S.again, fg: t.again, bg: t.againTint };
    case 'good': return { icon: 'done', label: S.good, fg: t.good, bg: t.goodTint };
    default: return { icon: 'bolt', label: S.easy, fg: t.easy, bg: t.easyTint };
  }
}
