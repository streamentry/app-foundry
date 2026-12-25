/** A calendar day on the owner's wall, written YYYY-MM-DD. Counted in whole days, so that no clock change can lose one. */
export type Day = string;
const LENGTH = 86_400_000;
const noon = (day: Day): number => Date.parse(`${day}T12:00:00Z`);

export function dayOf(ms: number): Day {
  const d = new Date(ms);
  const pad = (n: number): string => `${n}`.padStart(2, '0');
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
}
export const addDays = (day: Day, n: number): Day =>
  new Date(noon(day) + n * LENGTH).toISOString().slice(0, 10);
export const daysBetween = (from: Day, to: Day): number => (noon(to) - noon(from)) / LENGTH;
export const isDay = (v: unknown): v is Day =>
  typeof v === 'string' &&
  /^2\d{3}-\d\d-\d\d$/.test(v) &&
  !Number.isNaN(noon(v)) &&
  addDays(v, 0) === v;

/** When the clock on the wall shows this hour on that day. */
export const atHour = (day: Day, hour: number): number => {
  const d = new Date(noon(day));
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hour).getTime();
};
