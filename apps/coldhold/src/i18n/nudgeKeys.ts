import type { NudgeTrigger } from '../domain/reminderPlan.ts';
import type { MessageKey } from '../domain/messages.ts';

/** Handwritten notification lines per trigger, in rotation order. Every key is written out so tests can find it. */
export const NUDGE_KEYS: Readonly<Record<NudgeTrigger, { readonly title: MessageKey; readonly lines: readonly MessageKey[] }>> = {
  recheck: {
    title: 'nudge.recheck.title',
    lines: ['nudge.recheck.1', 'nudge.recheck.2', 'nudge.recheck.3', 'nudge.recheck.4', 'nudge.recheck.5', 'nudge.recheck.6'],
  },
  drift: {
    title: 'nudge.drift.title',
    lines: ['nudge.drift.1', 'nudge.drift.2', 'nudge.drift.3', 'nudge.drift.4', 'nudge.drift.5', 'nudge.drift.6'],
  },
  week: {
    title: 'nudge.week.title',
    lines: ['nudge.week.1', 'nudge.week.2', 'nudge.week.3', 'nudge.week.4', 'nudge.week.5', 'nudge.week.6'],
  },
  quiet: {
    title: 'nudge.quiet.title',
    lines: ['nudge.quiet.1', 'nudge.quiet.2', 'nudge.quiet.3', 'nudge.quiet.4', 'nudge.quiet.5', 'nudge.quiet.6'],
  },
};
