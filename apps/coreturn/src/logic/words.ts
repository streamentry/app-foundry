import type { BackupTrouble } from './backup.ts';
import type { Fault, LostWhy, Step } from './shop.ts';

/** Words that stand on more than one page or in a file. */
export const STEP_WORDS: Readonly<Record<Step, string>> = {
  job: 'On the job',
  van: 'In the van',
  credit: 'Awaiting credit',
  credited: 'Credited',
  lost: 'Lost',
};
export const LOST_WORDS: Readonly<Record<LostWhy, string>> = {
  late: 'Window missed',
  refused: 'Core refused',
  kept: 'Kept the part',
  other: 'Something else',
};
export const sayCores = (n: number): string => `${n} ${n === 1 ? 'core' : 'cores'}`;

/** Why something was not saved, and what to do about it. */
export const FAULT_WORDS: Readonly<Record<Fault, string>> = {
  gone: 'This core is not on the board any more.',
  'wrong-step': 'The core is already in another bin.',
  'nothing-ticked': 'Tick at least one core.',
  'no-name': 'The supplier needs a name.',
  'name-taken': 'There is already a supplier with this name.',
  'bad-window': 'Enter a window of 1 to 730 days, or pick No window.',
  'supplier-in-use': 'Cores still hang on this supplier, open or closed. Delete those first.',
  'no-supplier': 'Pick the supplier who charged for the core.',
  'no-part': 'Say which part it is.',
  'too-long': 'One of the texts is too long.',
  'bad-sum': 'Enter the core charge as a sum above zero.',
  'nothing-received': 'If nothing came back, close the core as lost.',
  'more-than-charge':
    'The credit is more than the core charge. Enter only the part that is for this core.',
  'bad-day': 'One of the days does not exist.',
  'future-day': 'That day has not come yet.',
  'day-order': 'The days are out of order. A core is bought first, then returned, then credited.',
  'too-many': 'The board is full. Export a CSV, then delete old closed cores.',
};
export const MONEY_WORDS = {
  empty: 'Enter a sum.',
  zero: 'The sum has to be above zero.',
  unclear: 'Type the sum with one point for the cents, such as 1234.50.',
  'too-much': 'That sum is too large for this app.',
} as const;
export const BACKUP_WORDS: Readonly<Record<BackupTrouble, string>> = {
  'not-a-backup': 'This file is not a Coreturn backup.',
  damaged: 'Something in this backup is damaged, so none of it was used.',
  newer: 'This backup comes from a newer Coreturn. Update the app first.',
  'too-big': 'This file is too large to be a Coreturn backup.',
};
