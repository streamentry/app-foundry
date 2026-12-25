/** Small readers for data that comes from outside: a file, or a row that may be damaged. Each one throws `Odd`. */
export class Odd extends Error {}

export type Raw = Readonly<Record<string, unknown>>;
const odd = (): never => {
  throw new Odd('unexpected data');
};
/** The value that `read` makes of it, or null when anything in it is odd. */
export function orNull<T>(read: () => T): T | null {
  try {
    return read();
  } catch (error) {
    if (error instanceof Odd) return null;
    throw error;
  }
}
export const demand = (good: boolean): void => {
  if (!good) odd();
};
const isRaw = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
export const raw = (value: unknown): Raw => (isRaw(value) ? value : odd());
export const list = (value: unknown, most: number): readonly unknown[] =>
  Array.isArray(value) && value.length <= most ? value : odd();
export const whole = (value: unknown, least: number, most: number): number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= least && value <= most
    ? value
    : odd();
/** Up to the year 2200. */
const LAST_MOMENT = 7_258_118_400_000;
export const moment = (value: unknown): number => whole(value, 0, LAST_MOMENT);
/** Text as the app itself would have stored it: trimmed and within its length. */
export const text = (value: unknown, most: number, least = 0): string =>
  typeof value === 'string' &&
  value === value.trim() &&
  value.length >= least &&
  value.length <= most
    ? value
    : odd();
export const flag = (value: unknown): boolean => (typeof value === 'boolean' ? value : odd());
export const oneOf = <T>(value: unknown, all: readonly T[]): T => {
  const found = all.find((item) => item === value);
  return found === undefined ? odd() : found;
};
export const maybe = <T>(value: unknown, read: (value: unknown) => T): T | null =>
  value === null ? null : read(value);
