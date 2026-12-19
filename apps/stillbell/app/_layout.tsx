import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { useColorScheme } from 'react-native';
import { TelemetryProvider } from '@foundry/telemetry';
import { dark, display, light } from '../src/theme';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const t = isDark ? dark : light;
  return (
    <TelemetryProvider>
      <Stack
        screenOptions={{
          statusBarStyle: isDark ? 'light' : 'dark',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.accent,
          headerTitleStyle: { color: t.ink, fontWeight: '700', fontFamily: display },
          contentStyle: { backgroundColor: t.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Stillbell' }} />
        <Stack.Screen name="session" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="history" options={{ title: 'History' }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </TelemetryProvider>
  );
}
