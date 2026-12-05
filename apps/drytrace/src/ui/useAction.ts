import { useCallback, useState } from 'react';

/** Runs a save or delete task, keeping the form's values on failure and exposing a readable error. */
export function useAction(): {
  readonly error: string | null;
  readonly busy: boolean;
  setError: (message: string | null) => void;
  run: (task: () => Promise<void>, fallback?: string) => Promise<boolean>;
} {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (task: () => Promise<void>, fallback = 'This could not be saved. Your entries are still here.') => {
    setError(null);
    setBusy(true);
    try {
      await task();
      return true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : fallback);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { error, busy, setError, run };
}
