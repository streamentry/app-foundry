import { useCallback, useRef, useState } from 'react';
import { router } from 'expo-router';
import { useApp } from '../state/AppState';
import { hapticSuccess } from './haptics';

export interface SaveOptions {
  /** Keep the sheet open, for save-and-add-another. */
  readonly stay?: boolean;
  /** Runs after the sheet closes. */
  readonly after?: () => void;
}

/** Runs a save: shows a plain error message, buzzes once on success, refreshes the records and closes the sheet. */
export function useFormSave() {
  const { refresh } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const guard = useRef(false);
  const save = useCallback(async (task: () => Promise<void>, options: SaveOptions = {}) => {
    if (guard.current) return false;
    guard.current = true;
    setError(null);
    setBusy(true);
    try {
      await task();
      hapticSuccess();
      await refresh();
      if (!options.stay) router.back();
      options.after?.();
      return true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
      return false;
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }, [refresh]);
  return { error, setError, busy, save };
}
