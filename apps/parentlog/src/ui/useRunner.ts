import { useCallback, useRef, useState } from 'react';

export interface Notice { readonly text: string; readonly tone: 'info' | 'error' }

/** Runs one async task at a time (a second tap is ignored), tracks `busy`, and turns its result or error into a notice. */
export function useRunner() {
  const [message, setMessage] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const run = useCallback(async (task: () => Promise<string | null>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const text = await task();
      if (text) setMessage({ text, tone: 'info' });
    } catch (e: unknown) {
      setMessage({ text: e instanceof Error ? e.message : 'Something went wrong.', tone: 'error' });
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  return { message, setMessage, busy, run };
}
