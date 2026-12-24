import type { Why } from './types.ts';

/** Said in place of a number. One short sentence each, on the pages and on the sheet. */
export const WHY: Readonly<Record<Why, string>> = {
  'nothing-weighed': 'Cannot say yet: nothing is weighed.',
  'no-cuts': 'Cannot say yet: no cut is weighed.',
  'no-prices': 'Cannot say yet: every price is zero.',
  'price-missing': 'Cannot say yet: a cut has no price.',
  'byproducts-exceed-cost': 'Cannot say: the by-products are worth more than the whole piece cost.',
  'not-closed': 'Close the ticket first.',
  'too-much-out': 'Cannot say: more was weighed out than came in.',
  'other-money': 'Other currency',
};
