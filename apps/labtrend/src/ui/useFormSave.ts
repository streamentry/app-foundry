import { useCallback, useRef, useState } from 'react';
import { router } from 'expo-router';
import { errorText } from '../domain/index.ts';
import { t } from '../i18n';
import { useApp } from '../state/AppState';
import { hapticSuccess } from './haptics';

export interface SaveOptions {
  readonly fallback?: string;
  /** Called after a successful save instead of closing the sheet. */
  readonly then?: () => void;
}

/** Runs a save once at a time: plain error text, one success buzz, refreshes the records and closes the sheet. */
export function useFormSave() {
  const { refresh } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const save = useCallback(async (task: () => Promise<void>, options: SaveOptions = {}) => {
    if (locked.current) return;
    locked.current = true;
    setError(null);
    setBusy(true);
    try {
      await task();
      hapticSuccess();
      await refresh();
      if (options.then) options.then();
      else router.back();
    } catch (e: unknown) {
      setError(errorText(e, t, options.fallback ?? t.couldNotSave));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }, [refresh]);
  return { error, setError, busy, save };
}
