import { useEffect, useRef } from 'react';
import { Alert, AppState } from 'react-native';
import { router, Stack, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { visit } from '../src/device/bell.ts';
import { clearTray } from '../src/device/tray.ts';
import { STENCIL, useStill, useTint } from '../src/pieces/look.ts';
import { changeSettings, find } from '../src/shelf/act.ts';
import { retry } from '../src/shelf/pictures.ts';
import { open, useShelf } from '../src/shelf/store.ts';

/** Coarse counts with constant names, never anything the user entered (docs/TELEMETRY.md). */
const EVENTS = ['feature_used'] as const;

open();
retry();
clearTray();

const PAGES = {
  hire: '',
  edit: 'Hire',
  pair: '',
  view: 'Picture details',
  extra: 'Add view',
  skip: 'Skip view',
  settle: 'Deposit',
  settings: 'Settings',
  restore: 'Restore',
} as const;
/** A tapped nudge opens its hire only from pages on which nothing can be lost. */
const RESTING = ['/', '/hire', '/settings'];

function follow(response: Notifications.NotificationResponse | null, path: string): void {
  if (response === null) return;
  Notifications.clearLastNotificationResponse();
  const id = response.notification.request.content.data?.hire;
  if (typeof id !== 'string' || find(id) === undefined || !RESTING.includes(path)) return;
  router.navigate({ pathname: '/hire', params: { id } });
}

export default function Root() {
  const tint = useTint();
  const still = useStill();
  const { phase, settingsLost } = useShelf();
  const path = usePathname();
  const here = useRef(path);
  useEffect(() => {
    here.current = path;
  }, [path]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(tint.ground).catch(() => undefined);
  }, [tint]);

  useEffect(() => {
    if (settingsLost)
      Alert.alert(
        'Settings were lost',
        'The usual ones are in place. Your hires are not affected.',
        [{ text: 'OK', onPress: () => void changeSettings({}) }],
      );
  }, [settingsLost]);

  useEffect(() => {
    if (phase !== 'ready') return undefined;
    visit();
    follow(Notifications.getLastNotificationResponse(), here.current);
    const touched = Notifications.addNotificationResponseReceivedListener((response) =>
      follow(response, here.current),
    );
    let away = false;
    const state = AppState.addEventListener('change', (next) => {
      // A permission question or the control centre is not a visit.
      if (next === 'background') away = true;
      if (next !== 'active' || !away) return;
      away = false;
      visit();
    });
    return () => {
      touched.remove();
      state.remove();
    };
  }, [phase]);

  return (
    <TelemetryProvider events={EVENTS}>
      <StatusBar style={path === '/walk' ? 'light' : 'auto'} />
      <Stack
        screenOptions={{
          animation: still ? 'none' : 'default',
          headerStyle: { backgroundColor: tint.ground },
          headerTintColor: tint.ink,
          headerTitleStyle: { ...STENCIL, fontSize: 20, color: tint.ink },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: tint.ground },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Hires' }} />
        <Stack.Screen name="walk" options={{ headerShown: false, title: 'Walk-round' }} />
        {Object.entries(PAGES).map(([name, title]) => (
          <Stack.Screen key={name} name={name} options={{ title }} />
        ))}
      </Stack>
    </TelemetryProvider>
  );
}
