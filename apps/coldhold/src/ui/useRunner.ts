import { useCallback, useState } from 'react';
import { errorText } from '../i18n';

export interface Message { readonly text: string; readonly tone: 'info' | 'error' }

/** Runs one async task at a time and turns its result or failure into a banner message. */
export function useRunner() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const run = useCallback(async (task: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await task();
      if (text) setMessage({ text, tone: 'info' });
    } catch (e: unknown) {
      setMessage({ text: errorText(e, 'err.generic'), tone: 'error' });
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, message, setMessage, run };
}

export type Run = (task: () => Promise<string | null>) => Promise<void>;
