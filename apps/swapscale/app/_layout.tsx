import { Stack } from 'expo-router';
import { TelemetryProvider } from '@foundry/telemetry';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { t } from '../src/i18n';
import { dark, light } from '../src/theme';

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const ink = isDark ? dark : light;
  return (
    <TelemetryProvider>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: ink.ground },
          headerTintColor: ink.signal,
          headerTitleStyle: { color: ink.ink, fontWeight: '700' },
          contentStyle: { backgroundColor: ink.ground },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Swapscale' }} />
        <Stack.Screen name="units" options={{ presentation: 'modal', title: '' }} />
        <Stack.Screen name="settings" options={{ title: t.settingsTitle }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </TelemetryProvider>
  );
}
