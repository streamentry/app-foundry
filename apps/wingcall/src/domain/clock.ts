const DAY = 1440;
const two = (n: number): string => String(n).padStart(2, '0');

/** Minutes after midnight as a clock shows them; past midnight it starts again. */
export function clock(minute: number, h24: boolean): string {
  const m = ((minute % DAY) + DAY) % DAY;
  const hour = Math.floor(m / 60);
  if (h24) return `${two(hour)}:${two(m % 60)}`;
  return `${hour % 12 || 12}:${two(m % 60)} ${hour < 12 ? 'am' : 'pm'}`;
}

/** Nobody misses an act that was announced a few seconds early, and no hall is empty a minute before it is. */
export const clockAt = (start: number, seconds: number, edge: 'start' | 'end'): number =>
  start + (edge === 'start' ? Math.floor(seconds / 60) : Math.ceil(seconds / 60));

/** 3:05, 60:00 */
export const length = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${two(Math.floor(seconds % 60))}`;

/** 24 min, 1 h 24 min. A begun minute counts. */
export function roughly(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes} min`;
  return minutes % 60 === 0 ? `${hours} h` : `${hours} h ${minutes % 60} min`;
}

/** Minutes from the start to the target, over midnight if need be. Null when it makes no sense as one. */
export function targetSpan(start: number, target: number): number | null {
  const span = (target - start + DAY) % DAY;
  return span === 0 || span > DAY / 2 ? null : span;
}
