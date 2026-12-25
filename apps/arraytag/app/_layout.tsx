import { useEffect, useRef } from 'react';
import { Alert, AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { router, Stack, usePathname } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { open, store, useStore } from '../src/keep/roofs.ts';
import { sweep } from '../src/phone/files.ts';
import { noteVisit } from '../src/phone/nudges.ts';
import { Button } from '../src/ui/controls.tsx';
import { useCalm, useColors } from '../src/ui/look.ts';
import { Nothing } from '../src/ui/Page.tsx';
import { EVENTS } from '../src/ui/useCount.ts';

open();
sweep();

/** Pages on which something is being entered. A nudge does not lead away from them. */
const ENTERING = ['-edit', '/swap', '/roof'];

function goTo(tap: Notifications.NotificationResponse | null, path: string): void {
  if (tap === null) return;
  Notifications.clearLastNotificationResponse();
  if (ENTERING.some((end) => path.endsWith(end))) return;
  const subject = String(tap.notification.request.content.data?.subject ?? '');
  if (subject === 'copy') return router.navigate('/settings');
  const id = subject.slice(subject.indexOf(':') + 1);
  if (!store().jobs.some((j) => j.id === id)) return;
  router.navigate({ pathname: subject.startsWith('unsent') ? '/give' : '/roof', params: { id } });
}

export default function Layout() {
  const p = useColors();
  const calm = useCalm();
  const path = usePathname();
  const { phase, prefsLost } = useStore();
  const here = useRef(path);
  useEffect(() => {
    here.current = path;
  }, [path]);
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(p.film);
  }, [p.film]);
  useEffect(() => {
    if (prefsLost)
      Alert.alert(
        'Settings could not be read',
        'Your jobs are fine. Reminders stay silent until you save Settings again.',
      );
  }, [prefsLost]);
  useEffect(() => {
    if (phase !== 'open') return undefined;
    noteVisit();
    goTo(Notifications.getLastNotificationResponse(), here.current);
    const subs = [
      Notifications.addNotificationResponseReceivedListener((tap) => goTo(tap, here.current)),
      AppState.addEventListener('change', (state) => {
        if (state === 'active') noteVisit();
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [phase]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: p.film }}>
      <TelemetryProvider events={EVENTS}>
        {phase === 'shut' ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Nothing icon="warning" line="The phone did not open your roofs">
              <Button look="main" icon="restore" label="Try again" onPress={open} />
            </Nothing>
          </View>
        ) : (
          <Stack
            screenOptions={{
              animation: calm ? 'none' : 'default',
              contentStyle: { backgroundColor: p.film },
              headerStyle: { backgroundColor: p.film },
              headerShadowVisible: false,
              headerTintColor: p.ink,
              headerTitleStyle: { fontWeight: '800', color: p.ink },
              headerBackButtonDisplayMode: 'minimal',
            }}
          >
            <Stack.Screen name="index" options={{ title: 'Roofs' }} />
            <Stack.Screen name="roof" options={{ title: '' }} />
            <Stack.Screen name="job-edit" options={{ title: 'Job' }} />
            <Stack.Screen name="face-edit" options={{ title: 'Roof face' }} />
            <Stack.Screen name="string-edit" options={{ title: 'String' }} />
            <Stack.Screen name="module" options={{ title: 'Module' }} />
            <Stack.Screen name="swap" options={{ title: 'Swap module' }} />
            <Stack.Screen name="checks" options={{ title: 'Checks' }} />
            <Stack.Screen name="give" options={{ title: 'Hand over' }} />
            <Stack.Screen name="gear" options={{ title: 'Equipment' }} />
            <Stack.Screen name="gear-edit" options={{ title: 'Equipment' }} />
            <Stack.Screen name="find" options={{ title: 'Find serial' }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          </Stack>
        )}
        <StatusBar style="auto" />
      </TelemetryProvider>
    </GestureHandlerRootView>
  );
}
