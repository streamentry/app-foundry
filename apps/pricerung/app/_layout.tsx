import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { TelemetryProvider } from '@foundry/telemetry';
import { refreshNudge } from '../src/services/nudges.ts';
import { applyDemo } from '../src/demo.ts';
import { getSnapshot, load } from '../src/store.ts';
import { useInk } from '../src/ui/theme.ts';

/** Coarse feature events (docs/TELEMETRY.md): constant names, never content. */
const APP_EVENTS = ['feature_used'] as const;
const SHEET = Platform.OS === 'ios' ? { presentation: 'formSheet' as const, sheetAllowedDetents: [0.94], sheetGrabberVisible: true } : { presentation: 'modal' as const };

// Storage is synchronous, so the first frame already shows the saved book.
if (!applyDemo()) load();

export default function RootLayout() {
  const p = useInk();
  useEffect(() => {
    refreshNudge(true);
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') refreshNudge(true); });
    const open = (r: Notifications.NotificationResponse | null): void => {
      const id: unknown = r?.notification.request.content.data?.itemId;
      if (typeof id !== 'string' || !getSnapshot().book.items.some((i) => i.id === id)) return;
      Notifications.clearLastNotificationResponse();
      router.push({ pathname: '/item/[id]', params: { id } });
    };
    // A tap that launched the app arrives before this listener exists, so it is read once here.
    open(Notifications.getLastNotificationResponse());
    const tap = Notifications.addNotificationResponseReceivedListener(open);
    return () => { app.remove(); tap.remove(); };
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
