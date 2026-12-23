import { useEffect } from 'react';
import { router, useRootNavigationState } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { reminderTarget } from '../domain/reminderTarget.ts';
import { tappedData } from './notifications.ts';

const handled = new Set<string>();

/**
 * Opens the right screen once per tapped notification, from a cold start too. The system keeps the last tap: it is
 * cleared here, or changing the language (which restarts the app's code) would open the unit again, and a second tap on
 * a reminder with the same id would do nothing.
 */
export function useNotificationRoute(): void {
  const ready = useRootNavigationState()?.key !== undefined;
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const id = response ? `${response.notification.request.identifier}|${response.notification.date}` : null;
    const data = tappedData(response);
    if (!ready || !id || !data || handled.has(id)) return;
    handled.add(id);
    Notifications.clearLastNotificationResponse();
    const href = reminderTarget(data);
    if (!href) return;
    if (router.canDismiss()) router.dismissAll();
    router.push(href);
  }, [ready, response]);
}
