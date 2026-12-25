import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { router, Stack, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { TelemetryProvider } from '@foundry/telemetry';
import { useDemoRoute } from '../src/demoRoute.ts';
import { sweep } from '../src/services/files.ts';
import { hello } from '../src/services/nudger.ts';
import { current, open, useStore } from '../src/state/store.ts';
import { TITLES } from '../src/strings.ts';
import { useInk, useStill } from '../src/ui/look.ts';
import { Stuck } from '../src/views/Stuck.tsx';

/** One coarse event with constant feature names: never a name, a title or a time (docs/TELEMETRY.md). */
const APP_EVENTS = ['feature_used'] as const;
/** Pages on which something is being written, or a recital is being run. A nudge does not take anybody away from them. */
const BUSY = ['/recital', '/act', '/break', '/run'];

open();
sweep();

/** A tapped nudge opens the recital it was about. */
function follow(tap: Notifications.NotificationResponse | null, path: string): void {
  if (!tap) return;
  Notifications.clearLastNotificationResponse();
  const { recitalId, kind } = tap.notification.request.content.data ?? {};
  const known = current().recitals.some((r) => r.id === recitalId);
  if (!known || BUSY.includes(path)) return;
  const params = { id: String(recitalId) };
  router.navigate(
    kind === 'after' ? { pathname: '/report', params } : { pathname: '/programme', params },
  );
}

export default function Root() {
  const ink = useInk();
  const still = useStill();
  const { phase, trouble } = useStore();
  const path = usePathname();
  const here = useRef(path);
  useDemoRoute();
  useEffect(() => {
    here.current = path;
  }, [path]);
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(ink.page).catch(() => undefined);
  }, [ink.page]);
  useEffect(() => {
    if (phase !== 'ready') return undefined;
    hello();
    follow(Notifications.getLastNotificationResponse(), here.current);
    const taps = Notifications.addNotificationResponseReceivedListener((tap) =>
      follow(tap, here.current),
    );
    const front = AppState.addEventListener('change', (s) => {
      if (s === 'active') hello();
    });
    return () => {
      taps.remove();
      front.remove();
    };
  }, [phase]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <TelemetryProvider events={APP_EVENTS}>
        {phase === 'stuck' && trouble ? (
          <Stuck trouble={trouble} />
        ) : (
          <Stack
            screenOptions={{
              animation: still ? 'none' : 'default',
              contentStyle: { backgroundColor: ink.page },
              headerStyle: { backgroundColor: ink.page },
              headerShadowVisible: false,
              headerTintColor: ink.cue,
              headerTitleStyle: { color: ink.ink },
              headerBackButtonDisplayMode: 'minimal',
            }}
          >
            <Stack.Screen name="index" options={{ title: TITLES.home }} />
            <Stack.Screen name="programme" options={{ title: TITLES.programme }} />
            <Stack.Screen name="recital" options={{ title: TITLES.recital }} />
            <Stack.Screen name="act" options={{ title: TITLES.act }} />
            <Stack.Screen name="break" options={{ title: TITLES.break }} />
            <Stack.Screen name="suggest" options={{ title: TITLES.suggest }} />
            <Stack.Screen name="run" options={{ title: TITLES.run }} />
            <Stack.Screen name="papers" options={{ title: TITLES.papers }} />
            <Stack.Screen name="report" options={{ title: TITLES.report }} />
            <Stack.Screen name="stage" options={{ title: TITLES.stage }} />
            <Stack.Screen name="settings" options={{ title: TITLES.settings }} />
          </Stack>
        )}
        <StatusBar style="auto" />
      </TelemetryProvider>
    </GestureHandlerRootView>
  );
}
