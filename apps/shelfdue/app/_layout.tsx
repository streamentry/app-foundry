import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack, router, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { TelemetryProvider } from '@foundry/telemetry';
import { applyDemo } from '../src/demo.ts';
import { useDemoRoute } from '../src/demoRoute.ts';
import { arrived } from '../src/nav.ts';
import { clearDelivered, refreshNudges } from '../src/services/nudges.ts';
import { load } from '../src/store.ts';
import { setBackdrop } from '../src/ui/backdrop.ts';
import { ticket, usePaint } from '../src/ui/theme.ts';

/** Coarse feature events (docs/TELEMETRY.md): constant names, never content. */
const APP_EVENTS = ['feature_used'] as const;
/** Screens where a typed value could be lost; a tapped note does not pull the owner off them. */
const EDITING: readonly string[] = ['/add', '/mark', '/fix', '/entry'];

// Storage is synchronous, so the first frame already shows today's walk.
if (!applyDemo()) load();

export default function RootLayout() {
  const p = usePaint();
  const path = usePathname();
  useDemoRoute();
  useEffect(() => {
    arrived();
  }, [path]);
  useEffect(() => {
    setBackdrop();
  }, [p]);
  useEffect(() => {
    const opened = (): void => {
      clearDelivered();
      refreshNudges(true);
    };
    opened();
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') opened();
    });
    return () => app.remove();
  }, []);
  useEffect(() => {
    // Every note is about the walk, which is the first screen. Typing in progress is left alone.
    const open = (r: Notifications.NotificationResponse | null): void => {
      if (!r) return;
      Notifications.clearLastNotificationResponse();
      if (!EDITING.includes(path) && router.canDismiss()) router.dismissAll();
    };
    // A tap that launched the app arrives before this listener exists, so it is read once here.
    open(Notifications.getLastNotificationResponse());
    const tap = Notifications.addNotificationResponseReceivedListener(open);
    // Only called while the app is open, where a note is not shown: plan again from what is true now.
    const held = Notifications.addNotificationReceivedListener(() => refreshNudges());
    return () => {
      tap.remove();
      held.remove();
    };
  }, [path]);
  return (
    <TelemetryProvider events={APP_EVENTS}>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.steel },
          headerTintColor: p.ink,
          headerTitleStyle: { color: p.ink, ...ticket, fontSize: 20 },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: p.steel },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Shelfdue' }} />
        <Stack.Screen name="add" options={{ title: 'Add batch' }} />
        <Stack.Screen name="batch" options={{ title: 'Batch' }} />
        <Stack.Screen name="mark" options={{ title: '' }} />
        <Stack.Screen name="fix" options={{ title: 'Correct batch' }} />
        <Stack.Screen name="setup" options={{ title: 'Shop setup' }} />
        <Stack.Screen name="entry" options={{ title: '' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style="auto" />
    </TelemetryProvider>
  );
}
