import { useCallback, useState } from 'react';

export type Message = { text: string; tone: 'info' | 'error' };
export type RunTask = (task: () => Promise<string | null>) => Promise<void>;

/** Runs one async action at a time, shows its result or error as a message and exposes a busy flag. */
export function useTask(): { message: Message | null; clear: () => void; busy: boolean; run: RunTask } {
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useCallback<RunTask>(async (task) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await task();
      if (text) setMessage({ text, tone: 'info' });
    } catch (e: unknown) {
      setMessage({ text: e instanceof Error ? e.message : 'Something went wrong.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  }, []);
  return { message, clear: () => setMessage(null), busy, run };
}
