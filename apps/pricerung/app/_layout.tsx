import { useEffect, useRef } from 'react';
import { Alert, AppState, Platform } from 'react-native';
import { Stack, router, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { TelemetryProvider } from '@foundry/telemetry';
import { FORMS, onReminderTap } from '../src/domain/nudges.ts';
import { clearDelivered, refreshNudge } from '../src/services/nudges.ts';
import { applyDemo } from '../src/demo.ts';
import { useDemoRoute } from '../src/demoRoute.ts';
import { getSnapshot, load } from '../src/store.ts';
import { setBackdrop } from '../src/ui/backdrop.ts';
import { useInk } from '../src/ui/theme.ts';

/** Coarse feature events (docs/TELEMETRY.md): constant names, never content. */
const APP_EVENTS = ['feature_used'] as const;
const SHEET = Platform.OS === 'ios' ? { presentation: 'formSheet' as const, sheetAllowedDetents: [0.94], sheetGrabberVisible: true } : { presentation: 'modal' as const };

// Storage is synchronous, so the first frame already shows the saved book.
if (!applyDemo()) load();

export default function RootLayout() {
  const p = useInk();
  useDemoRoute();
  const path = usePathname();
  const here = useRef(path);
  useEffect(() => { here.current = path; }, [path]);
  const sheetOpen = FORMS.includes(path);
  useEffect(() => setBackdrop(sheetOpen), [sheetOpen, p]);
  useEffect(() => {
    const opened = (): void => { clearDelivered(); refreshNudge(true); };
    opened();
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') opened(); });
    const open = (r: Notifications.NotificationResponse | null): void => {
      const id: unknown = r?.notification.request.content.data?.itemId;
      const item = getSnapshot().book.items.find((i) => i.id === id);
      if (!item) return;
      Notifications.clearLastNotificationResponse();
      const show = (): void => router.push({ pathname: '/item/[id]', params: { id: item.id } });
      const next = onReminderTap(here.current, item.id);
      if (next === 'open') show();
      if (next === 'ask') {
        Alert.alert(`Open ${item.name}?`, 'What you typed here is not saved yet.', [
          { text: 'Keep editing', style: 'cancel' },
          { text: 'Open', style: 'destructive', onPress: () => { router.dismissAll(); show(); } },
        ]);
      }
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
      <Stack screenOptions={{ headerShadowVisible: false, headerStyle: { backgroundColor: p.ground }, headerTintColor: p.ink, headerTitleStyle: { color: p.ink, fontWeight: '800' }, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: p.ground } }}>
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Items' }} />
        <Stack.Screen name="item/[id]" options={{ title: '' }} />
        <Stack.Screen name="order" options={{ title: 'Order' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="item-form" options={{ title: 'Item', ...SHEET }} />
        <Stack.Screen name="price-form" options={{ title: 'Price', ...SHEET }} />
      </Stack>
      <StatusBar style="auto" />
    </TelemetryProvider>
  );
}
