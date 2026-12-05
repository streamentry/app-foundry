import { useCallback, useRef, useState } from 'react';
import { changeAction } from '../data/repository';
import { completeAction } from '../domain/index.ts';
import { useApp } from '../state/AppState';

/** Marks action items done from any list. Errors become a message the screen can show. */
export function useActionOps() {
  const { today, refresh } = useApp();
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const complete = useCallback(async (id: string) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      await changeAction(id, (stored) => completeAction(stored, today, today));
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'That action could not be saved.');
    } finally {
      busy.current = false;
    }
  }, [today, refresh]);
  return { complete, error, clearError: () => setError(null) };
}
