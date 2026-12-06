import { Platform, useColorScheme, type TextStyle } from 'react-native';
import type { DayState, VisitStatus } from '../domain/index.ts';
import type { IconName } from '@foundry/icons';
import { DARK, LIGHT, type SweepPalette } from './palette';

export type { SweepPalette } from './palette';

export const fonts = {
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
  heading: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'sans-serif-medium' }),
} as const;

/** Fixed-width digits for durations and counts. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const MIN_TARGET = Platform.OS === 'android' ? 48 : 44;
export const PANEL_RADIUS = 14;

export function useSweepTheme(): { p: SweepPalette; dark: boolean } {
  const dark = useColorScheme() === 'dark';
  return { p: dark ? DARK : LIGHT, dark };
}

export type StateKey = DayState | VisitStatus;

export const STATE_WORD: Readonly<Record<StateKey, string>> = {
  notExpected: 'Not expected',
  expected: 'Expected',
  inProgress: 'In progress',
  unfinished: 'Unfinished',
  done: 'Done',
  doneWithIssues: 'Done with issues',
  missed: 'Missed',
  void: 'Void',
};

export const STATE_ICON: Readonly<Record<StateKey, IconName>> = {
  notExpected: 'calendar',
  expected: 'todo',
  inProgress: 'timer',
  unfinished: 'soon',
  done: 'done',
  doneWithIssues: 'warning',
  missed: 'overdue',
  void: 'void',
};

export function stateColor(p: SweepPalette, state: StateKey): string {
  switch (state) {
    case 'done': return p.done;
    case 'doneWithIssues': return p.issue;
    case 'unfinished': return p.issue;
    case 'missed': return p.missed;
    case 'expected':
    case 'inProgress': return p.expected;
    case 'void':
    case 'notExpected': return p.void;
  }
}
