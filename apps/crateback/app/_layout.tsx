import { useEffect } from 'react';
import { Alert, AppState } from 'react-native';
import { router, Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as SystemUI from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { useDemoRoute } from '../src/demoRoute.ts';
import { clearCopies } from '../src/services/files.ts';
import { noteOpened, refreshReminders } from '../src/services/reminders.ts';
import { load, useBook } from '../src/store.ts';
import { usePalette, useStillness } from '../src/ui/theme.ts';
import { Unreadable } from '../src/ui/Unreadable.tsx';

/** Coarse feature events (docs/TELEMETRY.md): constant names, never content. */
const APP_EVENTS = ['feature_used'] as const;
/** Screens where something is being typed. A tapped reminder does not pull the owner off them. */
const WRITING: readonly string[] = ['/slip', '/customer-edit', '/type-edit'];

// The database is read before the first frame, so the round is there when the app is.
load();
// Copies left from sharing on Android, where the other app may have needed them longer than the sheet was open.
clearCopies();

export default function Layout() {
  const p = usePalette();
  const still = useStillness();
  const path = usePathname();
  const { status, failure, settingsReset } = useBook();
  useDemoRoute();

  useEffect(() => {
    if (settingsReset)
      Alert.alert(
        'Settings were reset',
        'They could not be read. Your crate book is not affected. Check the limit, the currency and your business name.',
      );
  }, [settingsReset]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(p.paper).catch(() => undefined);
  }, [p]);

  useEffect(() => {
    noteOpened();
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active') noteOpened();
    });
    return () => front.remove();
  }, [status]);

  useEffect(() => {
    // Every reminder is about the round, which is the first screen.
    const follow = (tapped: Notifications.NotificationResponse | null): void => {
      if (tapped === null) return;
      Notifications.clearLastNotificationResponse();
      if (!WRITING.includes(path) && router.canDismiss()) router.dismissAll();
    };
    follow(Notifications.getLastNotificationResponse());
    const tap = Notifications.addNotificationResponseReceivedListener(follow);
    const heldBack = Notifications.addNotificationReceivedListener(() => refreshReminders());
    return () => {
      tap.remove();
      heldBack.remove();
    };
  }, [path]);

  return (
    <TelemetryProvider events={APP_EVENTS}>
      {status === 'failed' ? (
        <Unreadable failure={failure} />
      ) : (
        <Stack
          screenOptions={{
            animation: still ? 'none' : 'default',
            headerShadowVisible: false,
            headerStyle: { backgroundColor: p.paper },
            headerTintColor: p.ink,
            headerTitleStyle: { color: p.ink, fontWeight: '700' },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: p.paper },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Round' }} />
          <Stack.Screen name="slip" options={{ title: 'Door slip' }} />
          <Stack.Screen name="customer" options={{ title: '' }} />
          <Stack.Screen name="statement" options={{ title: 'Statement' }} />
          <Stack.Screen name="customer-edit" options={{ title: 'Customer' }} />
          <Stack.Screen name="types" options={{ title: 'Crate types' }} />
          <Stack.Screen name="type-edit" options={{ title: 'Crate type' }} />
          <Stack.Screen name="currency" options={{ title: 'Currency' }} />
          <Stack.Screen name="yard" options={{ title: 'Yard' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
      )}
      <StatusBar style="auto" />
    </TelemetryProvider>
  );
}
