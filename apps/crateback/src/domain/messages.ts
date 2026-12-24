import type { BackupFailure } from './backup.ts';
import type { LedgerCode } from './ledger.ts';

/** What the owner reads when the book refuses a change. */
export const LEDGER_MESSAGES: Record<LedgerCode, string> = {
  customer_not_found: 'This customer is no longer in the book. Go back to the round.',
  type_not_found:
    'One of these crate types is no longer in the book. Clear the slip and start again.',
  stop_not_found: 'This stop is already voided.',
  empty_stop: 'Nothing counted yet. Tap Out or Back first.',
  bad_count: 'A count must be a whole number from 0 to 9,999.',
  bad_day: 'That date does not exist. Pick another day.',
  future_day: 'That day has not come yet. Pick today or earlier.',
  duplicate_type: 'The same crate type is on this slip twice. Clear the slip and start again.',
  duplicate_stop: 'This stop is already booked.',
  retired_no_out:
    'Retired customers and crate types take returns only. Take the Out count down to 0, or bring them back first.',
  empty_name: 'Give it a name.',
  duplicate_name: 'That name is taken. Use another one.',
  bad_deposit: 'The value must be a plain amount, such as 4.50.',
  bad_owned: 'The owned count must be a whole number.',
};

/** Why a file was not restored. Shown after "Nothing on this phone has changed." */
export const BACKUP_MESSAGES: Record<BackupFailure, string> = {
  too_large: 'The file is too large to be a Crateback backup.',
  not_json: 'The file is not a Crateback backup, or it is cut short.',
  bad_shape: 'The file is missing its book.',
  wrong_app: 'The file was made by another app.',
  newer_version: 'The file was made by a newer Crateback. Update the app, then try again.',
  bad_settings: 'The settings in the file cannot be read.',
  bad_type: 'A crate type in the file is damaged.',
  bad_customer: 'A customer in the file is damaged.',
  bad_entry: 'A stop in the file is damaged.',
  duplicate_id: 'The file lists the same record twice.',
  duplicate_name: 'The file has two customers or two crate types with one name.',
  broken_link: 'A stop in the file belongs to a customer or crate type that is not in it.',
};
