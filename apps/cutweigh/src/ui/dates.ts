import type { Day } from '../domain/days.ts';

/** Noon, so that no time zone can move it to the day before. */
const at = (day: Day): Date => new Date(`${day}T12:00:00`);
export const longDay = (day: Day): string =>
  at(day).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
export const shortDay = (day: Day): string =>
  at(day).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: '2-digit' });
export const weekDay = (day: Day): string =>
  at(day).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
