import { useCallback, useRef, useState } from 'react';
import { router } from 'expo-router';
import type { Entry } from '../domain/index.ts';
import { useApp } from '../state/AppState';
import { hapticSuccess } from './haptics';

/**
 * Runs a save: shows a plain error message, gives one success haptic (never for a missed handover), refreshes the records
 * and closes the sheet. A second tap while a save is running is ignored.
 */
export function useFormSave() {
  const { refresh, markFresh } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const save = useCallback(async (task: () => Promise<Entry>, isNew: boolean) => {
    if (running.current) return;
    running.current = true;
    setError(null);
    setBusy(true);
    try {
      const saved = await task();
      if (!(saved.kind === 'handover' && saved.outcome === 'MISSED')) hapticSuccess();
      await refresh();
      if (isNew) markFresh(saved.id);
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [refresh, markFresh]);
  return { error, setError, busy, save };
}
