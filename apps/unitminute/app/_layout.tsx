import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useUnitTheme } from '../src/ui/theme';

export default function RootLayout() {
  return (
    <TelemetryProvider>
      <Shell />
    </TelemetryProvider>
  );
}

function Shell() {
  const { p, dark } = useUnitTheme();
  return (
    <AppStateProvider>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.canvas },
          headerTintColor: p.accent,
          headerTitleStyle: { color: p.ink, fontWeight: '700' },
          contentStyle: { backgroundColor: p.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Today' }} />
        <Stack.Screen name="sessions" options={{ title: 'Sessions' }} />
        <Stack.Screen name="session/[id]" options={{ title: '' }} />
        <Stack.Screen name="claims" options={{ title: 'Claims' }} />
        <Stack.Screen name="claim/[id]" options={{ title: '' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="segment-form" options={{ title: 'Edit minutes', presentation: 'modal' }} />
        <Stack.Screen name="amend-form" options={{ title: 'Amend session', presentation: 'modal' }} />
        <Stack.Screen name="claim-form" options={{ title: 'New claim', presentation: 'modal' }} />
        <Stack.Screen name="claim-action" options={{ title: 'Claim', presentation: 'modal' }} />
        <Stack.Screen name="label-form" options={{ title: 'Service', presentation: 'modal' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
  );
}
