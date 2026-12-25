import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { usePreventRemove } from 'expo-router';
import { DO, LEAVE } from '../strings.ts';

/** The question of the system before something is gone. */
export function ask(title: string, body: string, yes: string, go: () => void): void {
  Alert.alert(title, body, [
    { text: DO.cancel, style: 'cancel' },
    { text: yes, style: 'destructive', onPress: go },
  ]);
}
export const tell = ([title, body]: readonly [string, string]): void => Alert.alert(title, body);

/** Asks before a page with changes is left. The returned function is called right before leaving on purpose. */
export function useLeaveAsk(changed: boolean): () => void {
  const release = usePreventRemove(changed, ({ repeat }) => {
    Alert.alert(LEAVE.title, LEAVE.body, [
      { text: DO.stay, style: 'cancel' },
      {
        text: DO.leave,
        style: 'destructive',
        onPress: () => {
          release();
          repeat();
        },
      },
    ]);
  });
  return release;
}

/** One piece of work at a time: a second tap while the first is busy does nothing. */
export function useAlone(): readonly [boolean, (work: () => Promise<void>) => void] {
  const [busy, setBusy] = useState(false);
  const inside = useRef(false);
  const run = useCallback((work: () => Promise<void>): void => {
    if (inside.current) return;
    inside.current = true;
    setBusy(true);
    void work().finally(() => {
      inside.current = false;
      setBusy(false);
    });
  }, []);
  return [busy, run];
}

/** For a page that closes when its work is done: the second half of a double tap finds the door shut. */
export function useOnce(): (work: () => boolean) => void {
  const done = useRef(false);
  return useCallback((work) => {
    if (!done.current) done.current = work();
  }, []);
}

/** For a page that stays: a second tap in the same moment is dropped, so that Start and Finish cannot both be hit. */
const SAME_MOMENT = 450;
export function useOnceAtATime(): (work: () => void) => void {
  const last = useRef(0);
  return useCallback((work) => {
    const now = Date.now();
    if (Math.abs(now - last.current) < SAME_MOMENT) return;
    last.current = now;
    work();
  }, []);
}
