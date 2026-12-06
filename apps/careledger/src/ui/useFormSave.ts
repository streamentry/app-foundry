import { useCallback, useRef, useState } from 'react';
import { router } from 'expo-router';
import { useApp } from '../state/AppState';
import { hapticSuccess } from './haptics';

/** Runs a save: shows a plain error message, buzzes once on success, refreshes the records and closes the sheet. A ref blocks double taps. */
export function useFormSave() {
  const { refresh } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const save = useCallback(async (task: () => Promise<unknown>, fallback = 'This could not be saved.', after?: () => void) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    setBusy(true);
    try {
      await task();
      hapticSuccess();
      await refresh();
      if (after) after();
      else router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : fallback);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [refresh]);
  return { error, setError, busy, save };
}
