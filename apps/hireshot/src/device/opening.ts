import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { router, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { look } from '../shelf/store.ts';
import { visit } from './bell.ts';

/** Pages on which nothing is half written, so that a touched nudge may lead away from them. */
const CALM = new Set(['/', '/hire']);

/** Which hire a touched nudge was about, if it is still here. */
function hireIn(response: Notifications.NotificationResponse): string | null {
  const { hire } = response.notification.request.content.data ?? {};
  return look().hires.find((h) => h.id === hire)?.id ?? null;
}

/** Counts a visit whenever the app is opened, and takes the user from a touched nudge to its hire. */
export function useOpening(ready: boolean): void {
  const path = usePathname();
  const page = useRef(path);
  useEffect(() => {
    page.current = path;
  }, [path]);

  const touched = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!ready || !touched) return;
    Notifications.clearLastNotificationResponse();
    const id = hireIn(touched);
    if (id !== null && CALM.has(page.current))
      router.navigate({ pathname: '/hire', params: { id } });
  }, [ready, touched]);

  useEffect(() => {
    if (!ready) return undefined;
    visit();
    let left = false;
    // Only "background" is leaving. A permission question or the control centre makes the app inactive and no more.
    const heard = AppState.addEventListener('change', (state) => {
      if (state === 'background') left = true;
      if (state !== 'active' || !left) return;
      left = false;
      visit();
    });
    return () => heard.remove();
  }, [ready]);
}
