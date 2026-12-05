import { useCallback, useRef, useState } from 'react';

export interface Notice { readonly text: string; readonly tone: 'info' | 'error' }

/** Runs one async task at a time (a ref guards double taps), tracks `busy`, and turns the result or error into a notice. */
export function useRunner() {
  const [message, setMessage] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const run = useCallback(async (task: () => Promise<string | null>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const text = await task();
      if (text) setMessage({ text, tone: 'info' });
    } catch (e: unknown) {
      setMessage({ text: e instanceof Error ? e.message : 'Something went wrong.', tone: 'error' });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, []);
  return { message, setMessage, busy, run };
}
