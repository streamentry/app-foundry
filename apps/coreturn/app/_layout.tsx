import { useEffect, useRef } from 'react';
import { Alert, AppState } from 'react-native';
import { router, Stack, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { useDemoRoute } from '../src/demoRoute.ts';
import { changePrefs } from '../src/keep/act.ts';
import { look, open, useBoard } from '../src/keep/store.ts';
import { NUDGES } from '../src/logic/prefs.ts';
import { stepOf } from '../src/logic/shop.ts';
import { welcome } from '../src/phone/bell.ts';
import { emptyTray } from '../src/phone/papers.ts';
import { LEAN, useCalm, usePaint } from '../src/ui/style.ts';

/** Coarse feature counts, always with a constant name (docs/TELEMETRY.md). */
const EVENTS = ['feature_used'] as const;
/** Pages on which something may be half written. A tapped nudge does not take the owner away from them. */
const FORMS = ['/log', '/hand-over', '/credit', '/lost', '/supplier-edit', '/restore'];

open();
emptyTray();

const TITLES = {
  log: 'Core tag',
  core: 'Core',
  'drop-off': 'Drop-off',
  'hand-over': 'Hand over',
  credit: 'Credit',
  lost: 'Lost core',
  suppliers: 'Suppliers',
  supplier: 'Supplier',
  'supplier-edit': 'Supplier',
  statement: 'Statement',
  closed: 'Closed cores',
  restore: 'Two boards',
  settings: 'Settings',
} as const;

/** A nudge about the van opens the drop-off run, the others the core they name. */
function followNudge(response: Notifications.NotificationResponse | null, path: string): void {
  if (response === null) return;
  Notifications.clearLastNotificationResponse();
  if (FORMS.includes(path)) return;
  const { kind, subject } = response.notification.request.content.data ?? {};
  if (!NUDGES.some((name) => name === kind)) return;
  const { shop } = look();
  if (kind === 'van') {
    if (shop.cores.some((c) => stepOf(c) === 'van')) router.navigate('/drop-off');
  } else if (shop.cores.some((c) => c.id === subject))
    router.navigate({ pathname: '/core', params: { id: String(subject) } });
}

export default function Layout() {
  const paint = usePaint();
  const calm = useCalm();
  const { phase, prefsLost } = useBoard();
  const path = usePathname();
  const here = useRef(path);
  useDemoRoute();
  useEffect(() => {
    here.current = path;
  }, [path]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(paint.floor).catch(() => undefined);
  }, [paint]);

  useEffect(() => {
    if (prefsLost)
      Alert.alert(
        'Settings could not be read',
        'Your cores are fine. Nudges stay silent until you keep the usual settings or change them.',
        [
          { text: 'Later', style: 'cancel' },
          { text: 'Keep these', onPress: () => void changePrefs({}) },
        ],
      );
  }, [prefsLost]);

  useEffect(() => {
    if (phase !== 'ready') return undefined;
    welcome();
    followNudge(Notifications.getLastNotificationResponse(), here.current);
    const tapped = Notifications.addNotificationResponseReceivedListener((response) =>
      followNudge(response, here.current),
    );
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active') welcome();
    });
    return () => {
      tapped.remove();
      front.remove();
    };
  }, [phase]);

  return (
    <TelemetryProvider events={EVENTS}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          animation: calm ? 'none' : 'default',
          headerStyle: { backgroundColor: paint.slab },
          headerTintColor: paint.onslab,
          headerTitleStyle: { ...LEAN, fontSize: 19, color: paint.onslab },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: paint.floor },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Board' }} />
        {Object.entries(TITLES).map(([name, title]) => (
          <Stack.Screen key={name} name={name} options={{ title }} />
        ))}
      </Stack>
    </TelemetryProvider>
  );
}
