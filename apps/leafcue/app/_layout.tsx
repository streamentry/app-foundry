import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { TelemetryProvider } from '@foundry/telemetry';
import { useColorScheme } from 'react-native';
import { dark, display, light } from '../src/theme';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const t = isDark ? dark : light;
  useEffect(() => { void Notifications.setBadgeCountAsync(0).catch(() => undefined); }, []);
  return (
    <TelemetryProvider>
      <Stack
        screenOptions={{
          statusBarStyle: isDark ? 'light' : 'dark',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.accent,
          headerTitleStyle: { color: t.ink, fontWeight: '800', fontFamily: display },
          contentStyle: { backgroundColor: t.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Leafcue' }} />
        <Stack.Screen name="plant" options={{ presentation: 'modal', title: 'Plant' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </TelemetryProvider>
  );
}
