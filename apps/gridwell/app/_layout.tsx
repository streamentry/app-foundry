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
          statusBarStyle: isDark ? 'light' : 'dark',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: ink.paper },
          headerTintColor: ink.accent,
          headerTitleStyle: { color: ink.graphite, fontWeight: '700' },
          contentStyle: { backgroundColor: ink.paper },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Gridwell' }} />
        <Stack.Screen name="settings" options={{ title: t.settingsTitle }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </TelemetryProvider>
  );
}
