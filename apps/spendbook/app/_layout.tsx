import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { TelemetryProvider } from '@foundry/telemetry';
import { dark, display, light } from '../src/theme';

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
          headerTitleStyle: { color: t.ink, fontWeight: '800', fontFamily: display },
          contentStyle: { backgroundColor: t.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Spendbook' }} />
        <Stack.Screen name="add" options={{ presentation: 'modal', title: 'Expense' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </TelemetryProvider>
  );
}
