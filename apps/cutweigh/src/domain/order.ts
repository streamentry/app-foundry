import type { Test } from './types.ts';

/** By the day of the test; two on one day by when they were entered. */
export const newestFirst = (tests: readonly Test[]): Test[] =>
  [...tests].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1,
  );
