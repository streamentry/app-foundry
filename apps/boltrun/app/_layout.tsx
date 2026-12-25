import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { router, Stack, usePathname } from 'expo-router';
import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  type NotificationResponse,
} from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { setBackgroundColorAsync } from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { noteVisit } from '../src/shop/nudger.ts';
import { sweep } from '../src/shop/papers.ts';
import { now, open, useShop } from '../src/shop/store.ts';
import { TAPE_FACE, useColors, useLessMotion } from '../src/ui/looks.ts';
import { Stuck } from '../src/ui/Stuck.tsx';
import { CLOTH, EXTRAS, JOBS, NEW, PIECE, ROLL, SETTINGS, SHEET, WORKSHEET } from '../src/words.ts';

/** The only event of our own. Its one property is a constant word from the code, never something typed. */
const EVENTS = ['feature_used'] as const;
/** Pages on which something may be half written. A nudge never pulls anybody off them. */
const DESKS = ['/piece', '/cloth', '/extras', '/name', '/new'];

open();
sweep();

function followNudge(tapped: NotificationResponse | null, from: string): void {
  if (!tapped) return;
  clearLastNotificationResponse();
  const id = tapped.notification.request.content.data?.job;
  if (typeof id !== 'string' || !now().jobs.some((j) => j.id === id)) return;
  if (!DESKS.includes(from)) router.navigate({ pathname: '/job', params: { id } });
}

export default function Layout() {
  const colors = useColors();
  const lessMotion = useLessMotion();
  const { phase } = useShop();
  const pathname = usePathname();
  const here = useRef(pathname);
  useEffect(() => {
    here.current = pathname;
  }, [pathname]);
  useEffect(() => {
    setBackgroundColorAsync(colors.table).catch(() => undefined);
  }, [colors]);
  useEffect(() => {
    if (phase !== 'open') return;
    noteVisit();
    followNudge(getLastNotificationResponse(), here.current);
    const subscriptions = [
      addNotificationResponseReceivedListener((tapped) => followNudge(tapped, here.current)),
      AppState.addEventListener('change', (state) => {
        if (state === 'active') noteVisit();
      }),
    ];
    return () => subscriptions.forEach((s) => s.remove());
  }, [phase]);

  const titles = {
    new: NEW.title,
    job: WORKSHEET.title,
    name: WORKSHEET.edit,
    piece: PIECE.edit,
    cloth: CLOTH.title,
    extras: EXTRAS.title,
    roll: ROLL.title,
    sheet: SHEET.title,
    settings: SETTINGS.title,
  };
  return (
    <TelemetryProvider events={EVENTS}>
      <StatusBar style="auto" />
      {phase === 'stuck' ? (
        <Stuck />
      ) : (
        <Stack
          screenOptions={{
            animation: lessMotion ? 'none' : 'default',
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            headerTintColor: colors.link,
            headerStyle: { backgroundColor: colors.table },
            headerTitleStyle: { fontFamily: TAPE_FACE, fontSize: 18, color: colors.ink },
            contentStyle: { backgroundColor: colors.table },
          }}
        >
          <Stack.Screen name="index" options={{ title: JOBS.title, headerShown: false }} />
          {Object.entries(titles).map(([name, title]) => (
            <Stack.Screen key={name} name={name} options={{ title }} />
          ))}
        </Stack>
      )}
    </TelemetryProvider>
  );
}
