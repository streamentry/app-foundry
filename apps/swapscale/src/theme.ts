export { dark, light, type Ink } from './palette';

/** Numbers use the system face with lining, tabular figures so digits do not jump while typing. */
export const numberText = { fontVariant: ['lining-nums' as const, 'tabular-nums' as const] };
