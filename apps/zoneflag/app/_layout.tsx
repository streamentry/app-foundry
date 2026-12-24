import { useEffect } from 'react';
import { AppState } from 'react-native';
import { router, Stack, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { TelemetryProvider } from '@foundry/telemetry';
import { now, open, useKept } from '../src/keep/store.ts';
import { tidyAlbum } from '../src/phone/act.ts';
import { visited } from '../src/phone/bell.ts';
import { clearTray } from '../src/phone/send.ts';
import { ShutDoor } from '../src/ui/ShutDoor.tsx';
import { useLook, useStill } from '../src/ui/look.ts';

/** One event with constant feature names (docs/TELEMETRY.md). */
const EVENTS = ['feature_used'] as const;
/** Pages on which something is being written or walked. A tapped nudge does not pull anybody off them. */
const AT_WORK: readonly string[] = ['/walk', '/part', '/view', '/station', '/fix'];

// Read before the first frame: the yard is there when the app is.
open();
clearTray();
tidyAlbum();

/** Opens what the nudge was about, if it is still in the yard. */
function follow(tap: Notifications.NotificationResponse | null, path: string): void {
  if (tap === null) return;
  Notifications.clearLastNotificationResponse();
  if (AT_WORK.includes(path)) return;
  const { kind, about } = tap.notification.request.content.data ?? {};
  if (typeof about !== 'string') return;
  const { heads, parts, stations, views } = now().yard;
  const has = (all: readonly { readonly id: string }[]): boolean => all.some((x) => x.id === about);
  if (kind === 'season') router.navigate({ pathname: '/season', params: { kind: about } });
  if (kind === 'trouble' && (has(heads) || has(parts)))
    router.navigate({ pathname: '/flag', params: { id: about } });
  if (kind === 'unwalked' && has(stations))
    router.dismissTo({ pathname: '/', params: { station: about } });
  if (kind === 'bare' && has(views)) router.dismissTo({ pathname: '/', params: { view: about } });
}

export default function Frame() {
  const look = useLook();
  const still = useStill();
  const { state } = useKept();
  const path = usePathname();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(look.ground).catch(() => undefined);
  }, [look.ground]);
  useEffect(() => {
    visited();
    const front = AppState.addEventListener('change', (next) => {
      if (next === 'active') visited();
    });
    return () => front.remove();
  }, [state]);
  useEffect(() => {
    if (state !== 'open') return undefined;
    follow(Notifications.getLastNotificationResponse(), path);
    const taps = Notifications.addNotificationResponseReceivedListener((tap) => follow(tap, path));
    return () => taps.remove();
  }, [state, path]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <TelemetryProvider events={EVENTS}>
        {state === 'open' ? (
          <Stack
            screenOptions={{
              animation: still ? 'none' : 'default',
              headerBackButtonDisplayMode: 'minimal',
              headerShadowVisible: false,
              headerStyle: { backgroundColor: look.ground },
              headerTintColor: look.ink,
              contentStyle: { backgroundColor: look.ground },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false, title: 'Yard' }} />
            <Stack.Screen
              name="walk"
              options={{ headerShown: false, gestureEnabled: false, title: 'Walk' }}
            />
            <Stack.Screen name="flag" options={{ title: 'Flag' }} />
            <Stack.Screen name="part" options={{ title: 'Buried part' }} />
            <Stack.Screen name="fix" options={{ title: 'Repair', presentation: 'modal' }} />
            <Stack.Screen name="station" options={{ title: 'Station' }} />
            <Stack.Screen name="view" options={{ title: 'View' }} />
            <Stack.Screen name="roll" options={{ title: 'Roll call' }} />
            <Stack.Screen name="chart" options={{ title: 'Door chart' }} />
            <Stack.Screen name="log" options={{ title: 'Repairs' }} />
            <Stack.Screen name="season" options={{ title: 'Season' }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          </Stack>
        ) : (
          <ShutDoor />
        )}
        <StatusBar style={path === '/' || path === '/walk' ? 'light' : 'auto'} />
      </TelemetryProvider>
    </GestureHandlerRootView>
  );
}
