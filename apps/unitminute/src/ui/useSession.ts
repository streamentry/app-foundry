import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getSession } from '../data/repository';
import type { Session } from '../domain/index.ts';

/** Loads one session from storage whenever its screen is focused, and again on demand. */
export function useSession(id: string | undefined) {
  const [session, setSession] = useState<Session | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!id) { setLoaded(true); return; }
    try {
      setSession(await getSession(id));
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This session could not be opened.');
    } finally {
      setLoaded(true);
    }
  }, [id]);
  useFocusEffect(useCallback(() => { void reload(); }, [reload]));
  return { session, loaded, error, reload, setSession };
}
