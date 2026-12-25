import type { SumFault } from './coin.ts';
import type { Fault, SkipReason } from './hire.ts';

/** What the app says when it refuses something. One sentence, and what to do about it where that is not obvious. */
export const FAULT_WORDS: Readonly<Record<Fault, string>> = {
  'no-thing': 'Write down what you are hiring.',
  'no-firm': 'Write down who it is from.',
  'no-views': 'Keep at least one view.',
  'no-name': 'Give the view a name.',
  'same-name': 'There is a view with this name already.',
  'too-many-views': 'A walk-round has room for 40 views.',
  'too-long': 'This text is too long.',
  'due-early': 'The return time is before the pick-up time.',
  'sum-zero': 'Enter a sum above zero.',
  'sum-high': 'This is more than the deposit.',
  'no-view': 'This view is no longer there.',
  'no-picture': 'Take a picture first.',
  'no-reason': 'Write down the reason.',
  'still-open': 'Match or skip every view first.',
  'not-now': 'This is locked at this point of the hire.',
};
export const SUM_WORDS: Readonly<Record<SumFault, string>> = {
  empty: 'Enter a sum.',
  shape: 'Write the sum like 150 or 150.50.',
  big: 'This sum is too large.',
};
export const SKIP_WORDS: Readonly<Record<SkipReason, string>> = {
  blocked: 'Could not get there',
  dark: 'Too dark',
  gone: 'Already handed over',
  other: 'Another reason',
};
export const count = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;
