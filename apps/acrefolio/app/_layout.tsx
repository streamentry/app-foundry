import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useAcreTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useAcreTheme();
  return (
    <TelemetryProvider>
    <AppStateProvider>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.canvas },
          headerTintColor: p.accent,
          headerTitleStyle: { color: p.ink, fontFamily: fonts.serif, fontWeight: '700' },
          contentStyle: { backgroundColor: p.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Systems' }} />
        <Stack.Screen name="system/[id]" options={{ title: '' }} />
        <Stack.Screen name="system-form" options={{ title: 'System', presentation: 'modal' }} />
        <Stack.Screen name="service-form" options={{ title: 'Service', presentation: 'modal' }} />
        <Stack.Screen name="pro" options={{ title: 'Acrefolio Pro', presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
    </TelemetryProvider>
  );
}
