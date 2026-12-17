import { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { changeAction } from '../data/repository';
import { actionDoneMessage } from '../domain/announce.ts';
import { completeAction } from '../domain/index.ts';
import { useApp } from '../state/AppState';

/** Marks action items done from any list. Errors become a message the screen can show. Success is spoken aloud. */
export function useActionOps() {
  const { today, refresh } = useApp();
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const complete = useCallback(async (id: string) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      let doneText = '';
      await changeAction(id, (stored) => {
        const next = completeAction(stored, today, today);
        doneText = next.text;
        return next;
      });
      await refresh();
      AccessibilityInfo.announceForAccessibility(actionDoneMessage(doneText));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'That action could not be saved.');
    } finally {
      busy.current = false;
    }
  }, [today, refresh]);
  return { complete, error, clearError: () => setError(null) };
}
