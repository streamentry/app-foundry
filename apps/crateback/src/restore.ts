import type { BackupResult } from './domain/backup.ts';
import { clearCopies } from './services/files.ts';
import { refreshReminders } from './services/reminders.ts';
import { dropAllSlips } from './slips.ts';
import { commit, markBooked } from './store.ts';

/**
 * Replaces the book and the settings together, or neither. What belonged to the old book goes with it: half-counted
 * slips, the undo, the pending reminder and earlier exported copies.
 */
export function restoreFrom(file: Extract<BackupResult, { ok: true }>): boolean {
  if (!commit({ book: file.book, settings: file.settings })) return false;
  dropAllSlips();
  markBooked(null);
  clearCopies();
  refreshReminders();
  return true;
}
