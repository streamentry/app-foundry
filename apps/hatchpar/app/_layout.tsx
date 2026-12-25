import { useEffect, useRef } from 'react';
import { Alert, AppState, Platform } from 'react-native';
import { Stack, router, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { TelemetryProvider } from '@foundry/telemetry';
import { applyDemo } from '../src/demo.ts';
import { useDemoRoute } from '../src/demoRoute.ts';
import { onReminderTap } from '../src/domain/nudges.ts';
import { clearDelivered, refreshNudge } from '../src/services/nudges.ts';
import { arrived } from '../src/nav.ts';
import { load } from '../src/store.ts';
import { setBackdrop } from '../src/ui/backdrop.ts';
import { useInk } from '../src/ui/theme.ts';

/** Coarse feature events (docs/TELEMETRY.md): constant names, never content. */
const APP_EVENTS = ['feature_used'] as const;
const SHEETS: readonly string[] = ['/plan-form', '/line', '/item-form', '/pitch-form'];
const SHEET = Platform.OS === 'ios' ? { presentation: 'formSheet' as const, sheetAllowedDetents: [0.94], sheetGrabberVisible: true } : { presentation: 'modal' as const };

// Storage is synchronous, so the first frame already shows today's list.
if (!applyDemo()) load();

export default function RootLayout() {
  const p = useInk();
  useDemoRoute();
  const path = usePathname();
  const here = useRef(path);
  useEffect(() => { here.current = path; arrived(); }, [path]);
  const sheetOpen = SHEETS.includes(path);
  useEffect(() => setBackdrop(sheetOpen), [sheetOpen, p]);
  useEffect(() => {
    const opened = (): void => { clearDelivered(); refreshNudge(true); };
    opened();
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') opened(); });
    // Every reminder is about the list or the day, and both start on the first screen.
    const open = (r: Notifications.NotificationResponse | null): void => {
      if (!r) return;
      Notifications.clearLastNotificationResponse();
      const show = (): void => { if (router.canDismiss()) router.dismissAll(); };
      if (onReminderTap(here.current) === 'open') { show(); return; }
      Alert.alert('Leave this screen?', 'What you typed here may not be saved yet.', [{ text: 'Keep editing', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: show }]);
    };
    // A tap that launched the app arrives before this listener exists, so it is read once here.
    open(Notifications.getLastNotificationResponse());
    const tap = Notifications.addNotificationResponseReceivedListener(open);
    // Only called while the app is open, where a reminder is not shown: plan it again.
    const held = Notifications.addNotificationReceivedListener(() => refreshNudge(false, true));
    return () => { app.remove(); tap.remove(); held.remove(); };
  }, []);
  return (
    <TelemetryProvider events={APP_EVENTS}>
      <Stack screenOptions={{ headerShadowVisible: false, headerStyle: { backgroundColor: p.ground }, headerTintColor: p.ink, headerTitleStyle: { color: p.ink, fontWeight: '700' }, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: p.ground } }}>
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Prep' }} />
        <Stack.Screen name="close" options={{ title: 'Close day' }} />
        <Stack.Screen name="menu" options={{ title: 'Menu' }} />
        <Stack.Screen name="history" options={{ title: 'History' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="plan-form" options={{ title: 'Plan', ...SHEET }} />
        <Stack.Screen name="line" options={{ title: '', ...SHEET }} />
        <Stack.Screen name="item-form" options={{ title: 'Item', ...SHEET }} />
        <Stack.Screen name="pitch-form" options={{ title: 'Pitch', ...SHEET }} />
      </Stack>
      <StatusBar style="auto" />
    </TelemetryProvider>
  );
}
