import type { IconName } from '@foundry/icons';
import type { CheckKind, Severity } from '../domain/checks.ts';
import type { BreakKind, Need } from '../domain/types.ts';
import type { Tone } from '../strings.ts';
import type { Shade } from './Say.tsx';

export const BREAK_ICON: Readonly<Record<BreakKind, IconName>> = {
  welcome: 'announce',
  interval: 'refreshments',
  awards: 'award',
  photo: 'camera',
};
export const NEED_ICON: Readonly<Record<Need, IconName>> = {
  stand: 'music',
  footstool: 'stairs',
  turner: 'document',
  chairs: 'sofa',
  microphone: 'microphone',
};
export const CHECK_ICON: Readonly<Record<CheckKind, IconName>> = {
  twice: 'people',
  straight: 'overdue',
  accompanist: 'people',
  soon: 'timer',
  target: 'overdue',
  length: 'clock',
  interval: 'refreshments',
  levels: 'sort',
};
export const SEVERITY_SHADE: Readonly<Record<Severity, Shade>> = {
  fix: 'late',
  look: 'wait',
  hint: 'pencil',
};
export const TONE: Readonly<Record<Tone, { readonly icon: IconName; readonly shade: Shade }>> = {
  late: { icon: 'overdue', shade: 'late' },
  good: { icon: 'done', shade: 'cue' },
  plain: { icon: 'clock', shade: 'pencil' },
};
