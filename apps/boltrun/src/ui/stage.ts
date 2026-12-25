import type { IconName } from '@foundry/icons';
import type { Stage } from '../core/job.ts';

export const STAGE_ICON: Readonly<Record<Stage, IconName>> = {
  draft: 'pencil',
  quoted: 'message',
  ordered: 'truck',
  cut: 'scissors',
};
/** A day as the phone writes days. */
export const writeDay = (day: string): string =>
  new Date(`${day}T12:00:00`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
