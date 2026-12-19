import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useOakTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useOakTheme();
  return (
    <TelemetryProvider>
    <AppStateProvider>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.canvas },
          headerTintColor: p.signal,
          headerTitleStyle: { color: p.ink, fontFamily: fonts.body, fontWeight: '700' },
          contentStyle: { backgroundColor: p.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Certifications' }} />
        <Stack.Screen name="cert/[id]" options={{ title: '' }} />
        <Stack.Screen name="cert-form" options={{ title: 'Certification', presentation: 'modal' }} />
        <Stack.Screen name="entry-form" options={{ title: 'Credits', presentation: 'modal' }} />
        <Stack.Screen name="cycle-form" options={{ title: 'New cycle', presentation: 'modal' }} />
        <Stack.Screen name="pro" options={{ title: 'CertOak Pro', presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
    </TelemetryProvider>
  );
}
