import { useCallback, useRef, useState } from 'react';
import { errorText } from '../domain/index.ts';
import { t } from '../i18n';

export interface Notice { readonly text: string; readonly tone: 'info' | 'error' }

/** Runs one async task at a time, tracks `busy`, and turns its result or error into a notice. */
export function useRunner() {
  const [message, setMessage] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const run = useCallback(async (task: () => Promise<string | null>) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const text = await task();
      if (text) setMessage({ text, tone: 'info' });
    } catch (e: unknown) {
      setMessage({ text: errorText(e, t, t.somethingWentWrong), tone: 'error' });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }, []);
  return { message, setMessage, busy, run };
}
