import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { Decision, Glyph, Grade } from '../domain/index.ts';
import type { IconName } from '@foundry/icons';
import { DARK, LIGHT, type LiftPalette } from './palette';

export type { LiftPalette } from './palette';

export const fonts = {
  /** System sans for body copy and labels. */
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  /** Heavier system face for state words, titles and figures. */
  heading: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
} as const;

/** Odometer and money use fixed-width digits so columns line up. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
/** State words are 15pt heavy caps with letter spacing. */
export const STATE_WORD: TextStyle = { fontFamily: fonts.heading, fontSize: 15, fontWeight: '800', letterSpacing: 1 };

export function useLiftTheme(): { p: LiftPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export function gradeColor(p: LiftPalette, grade: Grade): string {
  switch (grade) {
    case 'ok': return p.ok;
    case 'watch': return p.watch;
    case 'fix': return p.fix;
    case 'ungraded': return p.muted;
  }
}

export function decisionColor(p: LiftPalette, decision: Decision): string {
  switch (decision) {
    case 'approved': return p.ok;
    case 'declined': return p.declined;
    case 'pending': return p.watch;
  }
}

export const GRADE_ICON: Readonly<Record<Grade, IconName>> = { ungraded: 'todo', ok: 'done', watch: 'warning', fix: 'overdue' };
export const DECISION_ICON: Readonly<Record<Decision, IconName>> = { pending: 'soon', approved: 'done', declined: 'refuse' };

/** Each system's own line pictogram, drawn from the platform's native symbols. */
export const GLYPH_ICON: Readonly<Record<Glyph, IconName>> = {
  brakes: 'refuse', tires: 'shed', suspension: 'sort', steering: 'swap', fluids: 'drop', battery: 'bolt', lights: 'sun',
  belts: 'link', exhaust: 'flame', body: 'travel', generic: 'wrench',
};
