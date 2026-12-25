import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { router, Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { sweep } from '../src/services/files.ts';
import { noteVisit } from '../src/services/nudger.ts';
import { current, open, useLedger } from '../src/state/ledger.ts';
import { useColors, useReducedMotion } from '../src/ui/look.ts';
import { SLAB } from '../src/ui/Say.tsx';
import { Stuck } from '../src/views/Stuck.tsx';
import { BOOK, COSTS, ITEM, PRICE, REUSE, SETTINGS, START, TICKET, WEIGH } from '../src/words.ts';

/** The one event of this app; its only property is a constant feature name (docs/TELEMETRY.md). */
const EVENTS = ['feature_used'] as const;
/** Something is being typed on these pages. A nudge does not take anybody away from them. */
const TYPING = ['/weigh', '/price', '/start', '/reuse'];

open();
sweep();

/** A tapped nudge opens the ticket it is about, or the prices when it is about one. */
function follow(tap: Notifications.NotificationResponse | null, path: string): void {
  if (!tap) return;
  Notifications.clearLastNotificationResponse();
  const { kind, subject } = tap.notification.request.content.data ?? {};
  const known = current().tests.some((t) => t.id === subject);
  if (!known || TYPING.includes(path)) return;
  const pathname = kind === 'under' ? '/costs' : '/test';
  router.navigate({ pathname, params: { id: String(subject) } });
}

export default function Layout() {
  const colors = useColors();
  const still = useReducedMotion();
  const { phase } = useLedger();
  const path = usePathname();
  const here = useRef(path);
  useEffect(() => {
    here.current = path;
  }, [path]);
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.paper).catch(() => undefined);
  }, [colors]);
  useEffect(() => {
    if (phase !== 'ready') return undefined;
    noteVisit();
    follow(Notifications.getLastNotificationResponse(), here.current);
    const tapped = Notifications.addNotificationResponseReceivedListener((tap) =>
      follow(tap, here.current),
    );
    const front = AppState.addEventListener('change', (now) => {
      if (now === 'active') noteVisit();
    });
    return () => {
      tapped.remove();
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
            contentStyle: { backgroundColor: colors.paper },
            headerStyle: { backgroundColor: colors.paper },
            headerShadowVisible: false,
            headerTintColor: colors.ink,
            headerTitleStyle: { color: colors.ink, fontFamily: SLAB.fontFamily, fontSize: 18 },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: BOOK.title }} />
          <Stack.Screen name="start" options={{ title: START.title }} />
          <Stack.Screen name="test" options={{ title: TICKET.title }} />
          <Stack.Screen name="weigh" options={{ title: WEIGH.title }} />
          <Stack.Screen name="price" options={{ title: PRICE.title }} />
          <Stack.Screen name="costs" options={{ title: COSTS.title }} />
          <Stack.Screen name="reuse" options={{ title: REUSE.title }} />
          <Stack.Screen name="item" options={{ title: ITEM.title }} />
          <Stack.Screen name="settings" options={{ title: SETTINGS.title }} />
        </Stack>
      )}
      <StatusBar style="auto" />
    </TelemetryProvider>
  );
}
