import { useCallback, useRef, useState } from 'react';
import { router } from 'expo-router';
import { useApp } from '../state/AppState';
import { hapticSuccess } from './haptics';

/**
 * Runs a save: shows a plain error message, buzzes once on success, refreshes the records and closes the sheet.
 * `beforeLeave` runs just before closing, so the caller can let an intentional save past its unsaved-changes guard.
 * A second tap while a save is running is ignored (a ref, so it holds even before the next render).
 */
export function useFormSave(beforeLeave?: () => void) {
  const { refresh } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const save = useCallback(async (task: () => Promise<void>, fallback = 'This could not be saved.') => {
    if (running.current) return;
    running.current = true;
    setError(null);
    setBusy(true);
    try {
      await task();
      hapticSuccess();
      await refresh();
      beforeLeave?.();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : fallback);
      setBusy(false);
      running.current = false;
    }
  }, [refresh, beforeLeave]);
  return { error, setError, busy, save };
}
