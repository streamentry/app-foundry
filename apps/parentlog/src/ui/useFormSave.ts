import { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { router } from 'expo-router';
import { savedAnnouncement, type Entry } from '../domain/index.ts';
import { useApp } from '../state/AppState';
import { hapticSuccess } from './haptics';

/**
 * Runs a save: shows a plain error message, gives one success haptic (never for a missed handover), refreshes the records,
 * announces the result for screen readers and closes the sheet. `beforeClose` runs just before closing, so the caller can
 * let an intentional save past its unsaved-changes guard. A second tap while a save is running is ignored.
 */
export function useFormSave() {
  const { records, refresh, markFresh } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const save = useCallback(async (task: () => Promise<Entry>, isNew: boolean, beforeClose?: () => void) => {
    if (running.current) return;
    running.current = true;
    setError(null);
    setBusy(true);
    try {
      const saved = await task();
      if (!(saved.kind === 'handover' && saved.outcome === 'MISSED')) hapticSuccess();
      await refresh();
      AccessibilityInfo.announceForAccessibility(savedAnnouncement(saved, isNew, records.settings.currency));
      if (isNew) markFresh(saved.id);
      beforeClose?.();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This could not be saved.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [records.settings.currency, refresh, markFresh]);
  return { error, setError, busy, save };
}
