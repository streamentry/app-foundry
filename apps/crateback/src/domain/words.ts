const grouped = (n: number): string => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** A whole number with thousands separators and a real minus sign. */
export const count = (n: number): string => (n < 0 ? `\u2212${grouped(n)}` : grouped(n));

const some = (n: number, one: string, many: string): string =>
  `${count(n)} ${n === 1 ? one : many}`;

export const crates = (n: number): string => some(n, 'crate', 'crates');
export const customers = (n: number): string => some(n, 'customer', 'customers');
export const crateTypes = (n: number): string => some(n, 'crate type', 'crate types');
export const stops = (n: number): string => some(n, 'stop', 'stops');
export const dayCount = (n: number): string => some(n, 'day', 'days');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-12-04' as '4 Dec 2026', the same on every phone. */
export function plainDay(day: string): string {
  const [year, month, date] = day.split('-');
  return `${Number(date)} ${MONTHS[Number(month) - 1] ?? month} ${year}`;
}
