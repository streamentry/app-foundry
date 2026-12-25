import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { router, Stack, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { useDemoRoute } from '../src/demoRoute.ts';
import { sweepCopies } from '../src/services/copies.ts';
import { noteVisit } from '../src/services/nudger.ts';
import { current, open, useKept } from '../src/state/keep.ts';
import { LOT, NEED, PROJECT, SETTINGS, SHELF, USE, YARN } from '../src/strings.ts';
import { BOOK, useInk, useStill } from '../src/ui/look.ts';
import { Stuck } from '../src/views/Stuck.tsx';

/** One event name, always with a constant feature name (docs/TELEMETRY.md). */
const EVENTS = ['feature_used'] as const;

open();
sweepCopies();

/** A tapped nudge opens what it was about, unless something is being written down right now. */
function follow(tap: Notifications.NotificationResponse | null, path: string): void {
  if (!tap) return;
  Notifications.clearLastNotificationResponse();
  if (path.endsWith('-edit') || path === '/knit') return;
  const { kind, subject } = tap.notification.request.content.data ?? {};
  const { stash } = current();
  // Back to the front page that is already there, not a second one on top.
  if (kind === 'short') router.dismissTo({ pathname: '/', params: { view: 'buy' } });
  if (kind === 'held' && stash.projects.some((p) => p.id === subject))
    router.navigate({ pathname: '/project', params: { id: String(subject) } });
  const lot = kind === 'oddment' ? stash.lots.find((l) => l.id === subject) : undefined;
  if (lot) router.navigate({ pathname: '/yarn', params: { id: lot.yarnId } });
}

export default function Root() {
  const ink = useInk();
  const still = useStill();
  const { phase } = useKept();
  const path = usePathname();
  const pathNow = useRef(path);
  useDemoRoute();
  useEffect(() => {
    pathNow.current = path;
  }, [path]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(ink.felt).catch(() => undefined);
  }, [ink]);
  useEffect(() => {
    if (phase !== 'ready') return undefined;
    noteVisit();
    follow(Notifications.getLastNotificationResponse(), pathNow.current);
    const taps = Notifications.addNotificationResponseReceivedListener((tap) =>
      follow(tap, pathNow.current),
    );
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active') noteVisit();
    });
    return () => {
      taps.remove();
      front.remove();
    };
  }, [phase]);

  return (
    <TelemetryProvider events={EVENTS}>
      {phase === 'stuck' ? (
        <Stuck />
      ) : (
        <Stack
          screenOptions={{
            animation: still ? 'none' : 'default',
            contentStyle: { backgroundColor: ink.felt },
            headerStyle: { backgroundColor: ink.felt },
            headerShadowVisible: false,
            headerTintColor: ink.madder,
            headerTitleStyle: { color: ink.ink, fontFamily: BOOK, fontSize: 18 },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: SHELF.name }} />
          <Stack.Screen name="yarn" options={{ title: YARN.title }} />
          <Stack.Screen name="yarn-edit" options={{ title: YARN.newTitle }} />
          <Stack.Screen name="lot-edit" options={{ title: LOT.newTitle }} />
          <Stack.Screen name="project" options={{ title: PROJECT.title }} />
          <Stack.Screen name="project-edit" options={{ title: PROJECT.newTitle }} />
          <Stack.Screen name="need-edit" options={{ title: NEED.newTitle }} />
          <Stack.Screen name="knit" options={{ title: USE.title }} />
          <Stack.Screen name="settings" options={{ title: SETTINGS.title }} />
        </Stack>
      )}
      <StatusBar style="auto" />
    </TelemetryProvider>
  );
}
