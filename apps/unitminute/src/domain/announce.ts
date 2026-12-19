/** Spoken text for screen-reader announcements. Pure builders so the wording can be tested without a device. */

const minutesText = (n: number): string => `${n} ${n === 1 ? 'minute' : 'minutes'}`;
const unitsText = (n: number): string => `${n} ${n === 1 ? 'unit' : 'units'}`;

/** Announced after a service starts. A timed service says it is being timed; an untimed one says it counts once. */
export function announceStart(code: string, timed: boolean): string {
  return timed ? `Timing ${code}` : `${code} added, counts once`;
}

export function announcePaused(): string {
  return 'Timer paused';
}

export function announceFinished(minutes: number, units: number): string {
  return `Session finished. ${minutesText(minutes)}, ${unitsText(units)}`;
}

export function announceUnitReached(units: number, minutes: number): string {
  return `Unit ${units} reached at ${minutesText(minutes)}`;
}
