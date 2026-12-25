import { useEffect } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { useDemoRoute } from '../src/demoRoute.ts';
import { refreshNudges } from '../src/services/nudges.ts';
import { load, planById } from '../src/store.ts';
import { usePalette } from '../src/ui/theme.ts';

/** Coarse feature events (docs/TELEMETRY.md): constant names, never content. */
const APP_EVENTS = ['feature_used'] as const;

load();

function openFrom(response: Notifications.NotificationResponse | null): void {
  const id: unknown = response?.notification.request.content.data?.planId;
  if (typeof id !== 'string' || !planById(id)) return;
  Notifications.clearLastNotificationResponse();
  // Opens on top of whatever is there, so an unfinished edit is still underneath.
  router.push({ pathname: '/plan/[id]', params: { id } });
}

export default function RootLayout() {
  const p = usePalette();
  useDemoRoute();
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(p.ground).catch(() => undefined);
  }, [p.ground]);
  useEffect(() => {
    refreshNudges(true);
    const visits = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshNudges(true);
    });
    // A tap that started the app came before this listener, so it is read once.
    openFrom(Notifications.getLastNotificationResponse());
    const taps = Notifications.addNotificationResponseReceivedListener(openFrom);
    return () => {
      visits.remove();
      taps.remove();
    };
  }, []);
  return (
    <TelemetryProvider events={APP_EVENTS}>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.ground },
          headerTintColor: p.ink,
          headerTitleStyle: { color: p.ink },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: p.ground },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Plans' }} />
        <Stack.Screen name="plan/[id]" options={{ title: '' }} />
        <Stack.Screen name="edit" options={{ title: '' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style="auto" />
    </TelemetryProvider>
  );
}
