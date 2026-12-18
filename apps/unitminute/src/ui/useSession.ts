import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getSession } from '../data/repository';
import { demoOn } from '../demo';
import { demoRecords } from '../demoData.ts';
import { dateKey, type Session } from '../domain/index.ts';

/** Loads one session from storage whenever its screen is focused, and again on demand. */
export function useSession(id: string | undefined) {
  const [session, setSession] = useState<Session | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!id) { setLoaded(true); return; }
    if (demoOn()) {
      const demo = demoRecords(Date.now(), dateKey(new Date()));
      setSession([demo.active, ...demo.today].find((x) => x.id === id) ?? null);
      setError(null);
      setLoaded(true);
      return;
    }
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
