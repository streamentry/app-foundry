import { addDays, daysBetween } from './dates.ts';

export type DuePresetId = 'tomorrow' | 'week' | 'twoWeeks' | 'month';

export interface DuePreset {
  readonly id: DuePresetId;
  readonly days: 1 | 7 | 14 | 30;
  readonly label: 'Tomorrow' | '1 week' | '2 weeks' | '30 days';
}

/** Quick due-date choices shown above the date field on the action form. */
export const DUE_PRESETS: readonly DuePreset[] = [
  { id: 'tomorrow', days: 1, label: 'Tomorrow' },
  { id: 'week', days: 7, label: '1 week' },
  { id: 'twoWeeks', days: 14, label: '2 weeks' },
  { id: 'month', days: 30, label: '30 days' },
];

/** The due date a preset means, counted from today. */
export function presetDue(today: string, id: DuePresetId): string {
  const preset = DUE_PRESETS.find((p) => p.id === id);
  if (!preset) throw new RangeError('Unknown due date choice');
  return addDays(today, preset.days);
}

/** The preset whose date is the given due date, or null when the date is not one of them. */
export function presetFor(today: string, due: string | null): DuePresetId | null {
  if (due === null) return null;
  const match = DUE_PRESETS.find((p) => presetDue(today, p.id) === due);
  return match ? match.id : null;
}

/** Plain words for how far away a due date is: "3 days late", "Due today", "Due in 9 days". */
export function dueWords(dueOn: string, today: string): string {
  const days = daysBetween(today, dueOn);
  if (days < -1) return `${-days} days late`;
  if (days === -1) return '1 day late';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}
